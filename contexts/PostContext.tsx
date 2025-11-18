'use client';

import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";
import { extractVariables, renderTemplate } from "../lib/template";

export type Template = {
  id: string;
  name: string;
  platform: string;
  summary: string;
  body: string;
  variables: string[];
  createdAt: string;
  updatedAt: string;
};

export type PostStatus = "draft" | "pending" | "approved" | "scheduled" | "posted";

export type Post = {
  id: string;
  templateId: string;
  templateName: string;
  platform: string;
  title: string;
  notes?: string;
  variables: Record<string, string>;
  scheduledFor?: string;
  status: PostStatus;
  createdAt: string;
  updatedAt: string;
  approvedAt?: string;
  postedAt?: string;
};

type DraftPostInput = {
  templateId: string;
  title: string;
  variables: Record<string, string>;
  notes?: string;
  scheduledFor?: string;
};

type TemplateDraft = {
  name: string;
  summary: string;
  platform: string;
  body: string;
};

type State = {
  templates: Template[];
  posts: Post[];
};

type PostContextValue = {
  templates: Template[];
  posts: Post[];
  createTemplate: (payload: TemplateDraft) => void;
  updateTemplate: (id: string, changes: Partial<TemplateDraft>) => void;
  removeTemplate: (id: string) => void;
  createPostDraft: (payload: DraftPostInput) => void;
  updatePost: (id: string, changes: Partial<DraftPostInput & { status: PostStatus }>) => void;
  approvePost: (id: string) => void;
  schedulePost: (id: string, scheduledFor: string) => void;
  postNow: (id: string) => void;
  revertPost: (id: string, status?: PostStatus) => void;
  deletePost: (id: string) => void;
  renderPreview: (post: Post) => string;
  resetWorkspace: () => void;
};

const STORAGE_KEY = "agentic-social-state-v1";

const generateId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `id-${Math.random().toString(36).slice(2, 11)}`;
};

const demoState: State = {
  templates: [
    {
      id: "default-launch-teaser",
      name: "Launch Teaser",
      platform: "X / Twitter",
      summary: "Short teaser thread to announce upcoming releases.",
      body: `🚀 {{product_name}} is almost here!

{{hook_sentence}}

👉 Join the waitlist: {{cta_url}}
#{{primary_hashtag}}`,
      variables: ["product_name", "hook_sentence", "cta_url", "primary_hashtag"],
      createdAt: new Date("2024-01-15T08:00:00Z").toISOString(),
      updatedAt: new Date("2024-01-15T08:00:00Z").toISOString()
    }
  ],
  posts: []
};

const PostContext = createContext<PostContextValue | undefined>(undefined);

export function PostProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(demoState);
  const [isHydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const payload = window.localStorage.getItem(STORAGE_KEY);
    if (payload) {
      try {
        const parsed = JSON.parse(payload) as State;
        setState(parsed);
      } catch (error) {
        console.error("Failed to restore workspace", error);
      }
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!isHydrated || typeof window === "undefined") return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, isHydrated]);

  const createTemplate = useCallback((payload: TemplateDraft) => {
    setState((prev) => {
      const now = new Date().toISOString();
      const variables = extractVariables(payload.body);
      const template: Template = {
        id: generateId(),
        variables,
        createdAt: now,
        updatedAt: now,
        ...payload
      };

      return {
        ...prev,
        templates: [...prev.templates, template]
      };
    });
  }, []);

  const updateTemplate = useCallback((id: string, changes: Partial<TemplateDraft>) => {
    setState((prev) => {
      const nextTemplates = prev.templates.map((template) => {
        if (template.id !== id) return template;
        const body = changes.body ?? template.body;
        const variables = extractVariables(body);
        return {
          ...template,
          ...changes,
          body,
          variables,
          updatedAt: new Date().toISOString()
        };
      });

      const affectedTemplate = nextTemplates.find((tpl) => tpl.id === id);
      if (!affectedTemplate) {
        return { ...prev, templates: nextTemplates };
      }

      const sanitizedPosts = prev.posts.map((post) => {
        if (post.templateId !== id) return post;
        const filteredVars = Object.fromEntries(
          Object.entries(post.variables).filter(([key]) => affectedTemplate.variables.includes(key))
        );
        return {
          ...post,
          templateName: affectedTemplate.name,
          platform: affectedTemplate.platform,
          variables: filteredVars,
          updatedAt: new Date().toISOString()
        };
      });

      return { templates: nextTemplates, posts: sanitizedPosts };
    });
  }, []);

  const removeTemplate = useCallback((id: string) => {
    setState((prev) => ({
      templates: prev.templates.filter((template) => template.id !== id),
      posts: prev.posts.filter((post) => post.templateId !== id)
    }));
  }, []);

  const createPostDraft = useCallback((payload: DraftPostInput) => {
    setState((prev) => {
      const template = prev.templates.find((tpl) => tpl.id === payload.templateId);
      if (!template) return prev;

      const now = new Date().toISOString();
      const post: Post = {
        id: generateId(),
        templateId: template.id,
        templateName: template.name,
        platform: template.platform,
        title: payload.title,
        notes: payload.notes,
        variables: payload.variables,
        scheduledFor: payload.scheduledFor,
        status: "pending",
        createdAt: now,
        updatedAt: now
      };

      return {
        ...prev,
        posts: [post, ...prev.posts]
      };
    });
  }, []);

  const updatePost = useCallback(
    (id: string, changes: Partial<DraftPostInput & { status: PostStatus }>) => {
      setState((prev) => ({
        ...prev,
        posts: prev.posts.map((post) => {
          if (post.id !== id) return post;
          const status = changes.status ?? post.status;
          return {
            ...post,
            ...changes,
            status,
            updatedAt: new Date().toISOString()
          };
        })
      }));
    },
    []
  );

  const approvePost = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((post) => {
        if (post.id !== id) return post;
        const now = new Date().toISOString();
        return {
          ...post,
          status: "approved",
          approvedAt: now,
          updatedAt: now
        };
      })
    }));
  }, []);

  const schedulePost = useCallback((id: string, scheduledFor: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((post) => {
        if (post.id !== id) return post;
        return {
          ...post,
          status: "scheduled",
          scheduledFor,
          updatedAt: new Date().toISOString()
        };
      })
    }));
  }, []);

  const postNow = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((post) => {
        if (post.id !== id) return post;
        const now = new Date().toISOString();
        return {
          ...post,
          status: "posted",
          postedAt: now,
          updatedAt: now
        };
      })
    }));
  }, []);

  const revertPost = useCallback((id: string, status: PostStatus = "draft") => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((post) => {
        if (post.id !== id) return post;
        return {
          ...post,
          status,
          approvedAt: status === "approved" ? post.approvedAt : undefined,
          postedAt: status === "posted" ? post.postedAt : undefined,
          updatedAt: new Date().toISOString()
        };
      })
    }));
  }, []);

  const deletePost = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.filter((post) => post.id !== id)
    }));
  }, []);

  const renderPreview = useCallback(
    (post: Post) => {
      const template = state.templates.find((tpl) => tpl.id === post.templateId);
      if (!template) return "";
      return renderTemplate(template.body, post.variables, "___");
    },
    [state.templates]
  );

  const resetWorkspace = useCallback(() => {
    setState(demoState);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const value = useMemo<PostContextValue>(
    () => ({
      templates: state.templates,
      posts: state.posts,
      createTemplate,
      updateTemplate,
      removeTemplate,
      createPostDraft,
      updatePost,
      approvePost,
      schedulePost,
      postNow,
      revertPost,
      deletePost,
      renderPreview,
      resetWorkspace
    }),
    [
      state.templates,
      state.posts,
      createTemplate,
      updateTemplate,
      removeTemplate,
      createPostDraft,
      updatePost,
      approvePost,
      schedulePost,
      postNow,
      revertPost,
      deletePost,
      renderPreview,
      resetWorkspace
    ]
  );

  return <PostContext.Provider value={value}>{children}</PostContext.Provider>;
}

export function usePostWorkspace() {
  const context = useContext(PostContext);
  if (!context) {
    throw new Error("usePostWorkspace must be used within a PostProvider");
  }
  return context;
}
