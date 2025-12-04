import { createClient } from "@/lib/supabase/client";

const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

export type Thread = {
    thread_id: string;
    account_id: string | null;
    project_id?: string | null;
    is_public?: boolean;
    created_at: string;
    updated_at: string;
    metadata?: {
      workflow_id?: string;
      workflow_name?: string;
      workflow_run_name?: string;
      is_workflow_execution?: boolean;
      agent_id?: string;
      is_agent_builder?: boolean;
      [key: string]: any;
    };
    [key: string]: any;
  };
  
  export type Project = {
    id: string;
    name: string;
    description: string;
    account_id: string;
    created_at: string;
    updated_at?: string;
    sandbox: {
      vnc_preview?: string;
      sandbox_url?: string;
      id?: string;
      pass?: string;
    };
    is_public?: boolean;
    [key: string]: any;
  };
  

  export const getThread = async (threadId: string): Promise<Thread> => {
    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error('No access token available');
      }

      if (!API_URL) {
        throw new Error(
          'Backend URL is not configured. Set NEXT_PUBLIC_BACKEND_URL in your environment.',
        );
      }

      const response = await fetch(`${API_URL}/threads/${threadId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        cache: 'no-store',
      });

      if (!response.ok) {
        throw new Error(
          `Error getting thread: ${response.statusText} (${response.status})`,
        );
      }

      const data = await response.json();
      return data;
    } catch (error) {
      throw error;
    }
  };

export const updateThread = async (
    threadId: string,
    data: Partial<Thread>,
  ): Promise<Thread> => {
    const supabase = createClient();
  
    const updateData = { ...data };
  
    // Update the thread
    const { data: updatedThread, error } = await supabase
      .from('threads')
      .eq('thread_id', threadId)
      .update(updateData);
  
    if (error) {
      console.error('Error updating thread:', error);
      throw new Error(`Error updating thread: ${error.message}`);
    }
  
    return Array.isArray(updatedThread) ? updatedThread[0] : updatedThread;
  };

export const toggleThreadPublicStatus = async (
    threadId: string,
    isPublic: boolean,
  ): Promise<Thread> => {
    return updateThread(threadId, { is_public: isPublic });
};

const deleteSandbox = async (sandboxId: string): Promise<void> => {
  try {
    const supabase = createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }

    const response = await fetch(`${API_URL}/sandboxes/${sandboxId}`, {
      method: 'DELETE',
      headers,
    });

    if (!response.ok) {
      console.warn('Failed to delete sandbox, continuing with thread deletion');
    }
  } catch (error) {
    console.warn('Error deleting sandbox, continuing with thread deletion:', error);
  }
};

export const deleteThread = async (threadId: string, sandboxId?: string): Promise<void> => {
  try {
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }

    const url = new URL(`${API_URL}/threads/${threadId}`);
    if (sandboxId) url.searchParams.append('sandbox_id', sandboxId);

    const response = await fetch(url.toString(), { method: 'DELETE', headers });
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw new Error(text || `Failed to delete thread: ${response.status} ${response.statusText}`);
    }
  } catch (error) {
    console.error('Error deleting thread and related items:', error);
    throw error;
  }
};
  

export const getPublicProjects = async (): Promise<Project[]> => {
    try {
      const supabase = createClient();
  
      // Query for threads that are marked as public
      const { data: publicThreads, error: threadsError } = await supabase
        .from('threads')
        .select('project_id')
        .eq('is_public', true);
  
      if (threadsError) {
        console.error('Error fetching public threads:', threadsError);
        return [];
      }
  
      // If no public threads found, return empty array
      if (!publicThreads?.length) {
        return [];
      }
  
      // Extract unique project IDs from public threads
      const publicProjectIds = [
        ...new Set(publicThreads.map((thread) => thread.project_id)),
      ].filter(Boolean);
  
      // If no valid project IDs, return empty array
      if (!publicProjectIds.length) {
        return [];
      }
  
      // Get the projects that have public threads
      const { data: projects, error: projectsError } = await supabase
        .from('projects')
        .select('*')
        .in('project_id', publicProjectIds);
  
      if (projectsError) {
        console.error('Error fetching public projects:', projectsError);
        return [];
      }
  
      // Map database fields to our Project type
      const mappedProjects: Project[] = (projects || []).map((project) => ({
        id: project.project_id,
        name: project.name || '',
        description: project.description || '',
        account_id: project.account_id,
        created_at: project.created_at,
        updated_at: project.updated_at,
        sandbox: project.sandbox || {
          id: '',
          pass: '',
          vnc_preview: '',
          sandbox_url: '',
        },
        is_public: true, // Mark these as public projects
      }));
  
      return mappedProjects;
    } catch (err) {
      console.error('Error fetching public projects:', err);
      return [];
    }
  };



  export const getProject = async (projectId: string): Promise<Project> => {
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();

      if (!API_URL) {
        throw new Error(
          'Backend URL is not configured. Set NEXT_PUBLIC_BACKEND_URL in your environment.',
        );
      }

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (session?.access_token) {
        headers['Authorization'] = `Bearer ${session.access_token}`;
      }

      const response = await fetch(`${API_URL}/projects/${projectId}`, {
        method: 'GET',
        headers,
        cache: 'no-store',
      });

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error(`Project not found or not accessible: ${projectId}`);
        }
        throw new Error(
          `Error getting project: ${response.statusText} (${response.status})`,
        );
      }

      const data = await response.json();
      
      // Map to Project type
      const mappedProject: Project = {
        id: data.project_id || data.id,
        name: data.name || '',
        description: data.description || '',
        account_id: data.account_id,
        is_public: data.is_public || false,
        created_at: data.created_at,
        updated_at: data.updated_at,
        sandbox: (() => {
          // Handle sandbox as JSON string from API
          if (typeof data.sandbox === 'string') {
            try {
              const parsed = JSON.parse(data.sandbox);
              if (parsed.vnc_preview) {
                console.log('✅ [getProject] Found VNC configuration in sandbox');
              } else {
                console.log('⚠️ [getProject] Sandbox parsed but no VNC configured');
              }
              return parsed;
            } catch (e) {
              console.warn('❌ [getProject] Failed to parse sandbox JSON:', data.sandbox);
              return {
                id: '',
                pass: '',
                vnc_preview: '',
                sandbox_url: '',
              };
            }
          }
          // Handle sandbox as object (fallback)
          return data.sandbox || {
          id: '',
          pass: '',
          vnc_preview: '',
          sandbox_url: '',
          };
        })(),
      };

      return mappedProject;
    } catch (error) {
      console.error(`Error fetching project ${projectId}:`, error);
      throw error;
    }
  };


  export const updateProject = async (
    projectId: string,
    data: Partial<Project>,
  ): Promise<Project> => {
    const supabase = createClient();
    // Sanity check to avoid update errors
    if (!projectId || projectId === '') {
      console.error('Attempted to update project with invalid ID:', projectId);
      throw new Error('Cannot update project: Invalid project ID');
    }
  
    const { data: updatedData, error } = await supabase
      .from('projects')
      .eq('project_id', projectId)
      .update(data);
  
    if (error) {
      console.error('Error updating project:', error);
      throw error;
    }
  
    if (!updatedData || (Array.isArray(updatedData) && updatedData.length === 0)) {
      throw new Error('No data returned from update');
    }
  
    // Dispatch a custom event to notify components about the project change
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('project-updated', {
          detail: {
            projectId,
            updatedData: {
              id: (Array.isArray(updatedData) ? updatedData[0] : updatedData).project_id,
              name: (Array.isArray(updatedData) ? updatedData[0] : updatedData).name,
              description: (Array.isArray(updatedData) ? updatedData[0] : updatedData).description,
            },
          },
        }),
      );
    }
  
    // Return formatted project data - use same mapping as getProject
    const formatted = Array.isArray(updatedData) ? updatedData[0] : updatedData;
    return {
      id: formatted.project_id,
      name: formatted.name,
      description: formatted.description || '',
      account_id: formatted.account_id,
      created_at: formatted.created_at,
      sandbox: formatted.sandbox || {
        id: '',
        pass: '',
        vnc_preview: '',
        sandbox_url: '',
      },
    };
  };
