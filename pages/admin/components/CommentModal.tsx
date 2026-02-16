import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { supabase } from '../../../lib/supabase';

interface CommentModalProps {
  isOpen: boolean;
  orderId: string | number;
  onClose: () => void;
}

const CommentModal: React.FC<CommentModalProps> = ({ isOpen, orderId, onClose }) => {
  const [comments, setComments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Handle Escape key to close modal
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  // Fetch comments when modal opens
  useEffect(() => {
    if (!isOpen) return;

    const fetchComments = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('idle_order_comments')
          .select('*')
          .eq('order_id', String(orderId))
          .order('created_at', { ascending: false });

        if (error) throw error;
        setComments(data || []);
      } catch (err) {
        console.error('Error fetching comments:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchComments();
  }, [isOpen, orderId]);

    if (!isOpen) return null;

 

    return (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-4"
          role="presentation"
        >
            <div
              className="bg-white rounded-xl shadow-lg max-w-md w-full p-6 animate-fadeIn"
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-title"
              aria-describedby="modal-description"
            >
                <div className="flex items-center justify-between mb-4">
                    <h3 id="modal-title" className="text-lg font-bold text-gray-900">Comments</h3>
                    <button
                        onClick={onClose}
                        className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
                        aria-label="Close modal"
                    >
                        <X size={20} className="text-gray-500" />
                    </button>
                </div>

                <div id="modal-description" className="space-y-4">
                    <div>
                        <p className="text-sm text-gray-600 mb-4">
                            Order ID: <span className="font-semibold text-gray-900">{orderId}</span>
                        </p>
                    </div>

                    {loading ? (
                        <p className="text-sm text-gray-500 text-center py-4">Loading comments...</p>
                    ) : comments.length > 0 ? (
                        <div className="space-y-3 max-h-96 overflow-y-auto">
                            {comments.map((comment, index) => (
                                <div key={index} className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                                    <div className="flex items-start justify-between mb-1">
                                        <p className="font-medium text-sm text-gray-900">{comment.user_name}</p>
                                        <p className="text-xs text-gray-500">
                                            {new Date(comment.created_at).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{comment.comment_text}</p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-gray-500 text-center py-4">No comments yet</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CommentModal;