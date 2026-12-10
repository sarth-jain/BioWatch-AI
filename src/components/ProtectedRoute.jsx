import { useEffect, useState, useCallback } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

export default function ProtectedRoute() {
    const [loading, setLoading] = useState(true);
    const [isAdmin, setIsAdmin] = useState(false);

    const verifyAdminSession = useCallback(async () => {
        try {
            const { data: { user }, error: userErr } = await supabase.auth.getUser();
            if (userErr || !user) {
                setIsAdmin(false);
                return;
            }

            const { data: profile, error: profileErr } = await supabase
                .from('profiles')
                .select('role')
                .eq('id', user.id)
                .maybeSingle();

            if (profileErr || !profile || profile.role !== 'admin') {
                setIsAdmin(false);
                return;
            }

            setIsAdmin(true);
        } catch (error) {
            console.error('Auth verification failed:', error);
            setIsAdmin(false);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let active = true;

        async function runInitialCheck() {
            await verifyAdminSession();
        }

        runInitialCheck();

        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if (!active) return;

            if (event === 'SIGNED_OUT' || !session?.user) {
                setIsAdmin(false);
                setLoading(false);
                return;
            }

            setLoading(true);
            verifyAdminSession();
        });

        return () => {
            active = false;
            subscription?.unsubscribe();
        };
    }, [verifyAdminSession]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-eco-50">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-eco-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-eco-700 font-medium">Verifying access...</p>
                </div>
            </div>
        );
    }

    return isAdmin ? <Outlet /> : <Navigate to="/admin/login" replace />;
}
