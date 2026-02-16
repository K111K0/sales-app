import { toast } from 'sonner';

export const useToast = () => {
  return {
    success: (message: string, description?: string) => {
      toast.success(message, {
        description,
        duration: 4000,
      });
    },
    error: (message: string, description?: string) => {
      toast.error(message, {
        description,
        duration: 4000,
      });
    },
    info: (message: string, description?: string) => {
      toast.info(message, {
        description,
        duration: 3000,
      });
    },
    loading: (message: string) => {
      return toast.loading(message);
    },
    promise: <T,>(promise: Promise<T>, messages: { loading: string; success: string; error: string }) => {
      return toast.promise(promise, {
        loading: messages.loading,
        success: messages.success,
        error: messages.error,
      });
    },
    dismiss: (id?: string | number) => {
      if (id) {
        toast.dismiss(id);
      } else {
        toast.dismiss();
      }
    },
  };
};

export type Toast = ReturnType<typeof useToast>;
export type ToastMessage = Parameters<Toast['success']>[0];

// Example of normalization functions that could be used in the app
export function normalizeEmail(email: string | null | undefined): string {
  return email?.trim().toLowerCase() || '';
}

export default useToast;
