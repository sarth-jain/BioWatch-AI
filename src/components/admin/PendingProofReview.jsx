import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';

/**
 * Admin review queue for pending volunteer proof_submissions.
 * Approving a submission sets review_status = 'approved' and triggers report closure in PostgreSQL.
 */
export default function PendingProofReview({ onProofReviewed }) {
    const [pendingProofs, setPendingProofs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);
    const [error, setError] = useState('');
    const [feedback, setFeedback] = useState('');

    const fetchPendingProofs = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const { data, error: fetchErr } = await supabase
                .from('proof_submissions')
                .select(`
                    id,
                    report_id,
                    submitted_by,
                    role,
                    photo_url,
                    notes,
                    review_status,
                    created_at,
                    reports:report_id (
                        id,
                        report_number,
                        category,
                        status
                    )
                `)
                .eq('review_status', 'pending')
                .order('created_at', { ascending: true });

            if (fetchErr) throw fetchErr;
            setPendingProofs(data || []);
        } catch (err) {
            setError(`Failed to load pending proofs: ${err.message}`);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPendingProofs();
    }, [fetchPendingProofs]);

    async function handleReview(proofId, decision) {
        setProcessingId(proofId);
        setError('');
        setFeedback('');

        try {
            const { data: { user }, error: userErr } = await supabase.auth.getUser();
            if (userErr || !user) {
                throw new Error('Administrator session expired. Please log in again.');
            }

            const { data, error: updateErr } = await supabase
                .from('proof_submissions')
                .update({
                    review_status: decision,
                    reviewed_by: user.id,
                    reviewed_at: new Date().toISOString(),
                })
                .eq('id', proofId)
                .select('id, review_status');

            if (updateErr) throw updateErr;
            if (!data || data.length === 0) {
                throw new Error('Review blocked — verify your administrator permissions in Supabase.');
            }

            setPendingProofs(prev => prev.filter(p => p.id !== proofId));
            setFeedback(
                decision === 'approved'
                    ? 'Proof approved and report closed. ✅'
                    : 'Proof rejected.'
            );
            setTimeout(() => setFeedback(''), 3000);

            if (onProofReviewed) {
                await onProofReviewed();
            }
        } catch (err) {
            setError(err.message || 'Failed to update proof submission.');
        } finally {
            setProcessingId(null);
        }
    }

    if (loading) {
        return (
            <div className="glass-card p-6 mb-8 animate-pulse">
                <div className="h-5 bg-eco-200 rounded w-1/3 mb-3"></div>
                <div className="h-4 bg-eco-100 rounded w-2/3"></div>
            </div>
        );
    }

    return (
        <div className="glass-card overflow-hidden mb-8 border-l-4 border-l-amber-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-6 border-b border-eco-100 gap-2">
                <div>
                    <h3 className="font-bold text-eco-900 text-lg flex items-center gap-2">
                        <span>🔍</span>
                        Pending Proof Reviews
                        {pendingProofs.length > 0 && (
                            <span className="badge bg-amber-100 text-amber-800 border border-amber-200">
                                {pendingProofs.length} pending
                            </span>
                        )}
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                        Volunteer proof submissions require administrator approval before closing reports or appearing publicly.
                    </p>
                </div>
                <button
                    onClick={fetchPendingProofs}
                    className="btn-secondary text-xs px-3 py-1.5 self-start sm:self-auto"
                >
                    🔄 Refresh
                </button>
            </div>

            {error && (
                <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
                    ⚠️ {error}
                </div>
            )}
            {feedback && (
                <div className="mx-6 mt-4 p-3 bg-green-50 border border-green-200 rounded-xl text-xs text-green-700">
                    ✅ {feedback}
                </div>
            )}

            {pendingProofs.length === 0 ? (
                <div className="p-6 text-center text-sm text-gray-500">
                    ✅ No volunteer proof submissions awaiting review.
                </div>
            ) : (
                <div className="divide-y divide-eco-100">
                    {pendingProofs.map(proof => {
                        const report = proof.reports;
                        const isBusy = processingId === proof.id;
                        const isAlreadyClosed = report?.status === 'Closed';

                        return (
                            <div key={proof.id} className="p-5 flex flex-col md:flex-row md:items-center gap-4 hover:bg-eco-50/40 transition-colors">
                                {proof.photo_url ? (
                                    <a
                                        href={proof.photo_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="shrink-0"
                                    >
                                        <img
                                            src={proof.photo_url}
                                            alt={`Proof by ${proof.submitted_by}`}
                                            className="w-24 h-24 rounded-xl object-cover border border-eco-200 shadow-sm hover:opacity-90 transition-opacity"
                                        />
                                    </a>
                                ) : (
                                    <div className="w-24 h-24 rounded-xl bg-eco-50 border border-eco-200 flex items-center justify-center text-2xl shrink-0">
                                        📝
                                    </div>
                                )}

                                <div className="flex-1 min-w-0 space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        {report?.report_number ? (
                                            <span className="text-xs font-mono font-bold text-eco-700 bg-eco-50 border border-eco-200 px-2 py-0.5 rounded-lg">
                                                BW-{report.report_number}
                                            </span>
                                        ) : (
                                            <span className="text-xs font-mono text-gray-500">
                                                Report {proof.report_id?.slice(0, 8)}
                                            </span>
                                        )}
                                        {report?.category && (
                                            <span className="text-sm font-semibold text-eco-900">
                                                {report.category}
                                            </span>
                                        )}
                                        {isAlreadyClosed && (
                                            <span className="badge bg-amber-100 text-amber-800 border border-amber-200">
                                                ⚠️ Legacy / Already Closed
                                            </span>
                                        )}
                                    </div>

                                    <p className="text-xs text-gray-600">
                                        Submitted by <strong className="text-eco-900">{proof.submitted_by}</strong>
                                        {' · '}
                                        {new Date(proof.created_at).toLocaleString('en-IN', {
                                            day: 'numeric',
                                            month: 'short',
                                            year: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                        })}
                                    </p>

                                    {proof.notes && (
                                        <p className="text-sm text-gray-700 bg-white/80 border border-eco-100 rounded-lg p-2.5">
                                            {proof.notes}
                                        </p>
                                    )}
                                </div>

                                <div className="flex sm:flex-row md:flex-col gap-2 shrink-0">
                                    <button
                                        onClick={() => handleReview(proof.id, 'approved')}
                                        disabled={isBusy}
                                        className="text-xs px-4 py-2 bg-eco-600 text-white rounded-xl font-semibold hover:bg-eco-700 transition-colors disabled:opacity-50"
                                    >
                                        {isBusy ? 'Saving...' : '✅ Approve'}
                                    </button>
                                    <button
                                        onClick={() => handleReview(proof.id, 'rejected')}
                                        disabled={isBusy}
                                        className="text-xs px-4 py-2 bg-red-100 text-red-700 rounded-xl font-semibold hover:bg-red-200 transition-colors disabled:opacity-50"
                                    >
                                        {isBusy ? 'Saving...' : '❌ Reject'}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
