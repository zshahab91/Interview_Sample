"use client";

import React, {
    useState,
    useEffect,
    useRef,
    useCallback,
    useMemo,
    useTransition,
    useOptimistic,
    useActionState,
    memo,
    startTransition,
} from "react";

// Email data types for TypeScript
interface Email {
    id: string;
    from: string;
    subject: string;
    body: string;
    timestamp: string;
    read: boolean;
    starred: boolean;
    labels: string[];
}

interface EmailListState {
    emails: Email[];
    loading: boolean;
    hasMore: boolean;
    page: number;
    error: string | null;
}

interface VirtualItem {
    index: number;
    height: number;
    offsetTop: number;
}

// Action state for React 19 form actions
interface EmailActionState {
    status: 'idle' | 'pending' | 'success' | 'error';
    message?: string;
}

// Mock email data generator
const generateMockEmail = (id: number): Email => {
    const senders = [
        'john.doe@example.com',
        'sarah.smith@company.com',
        'mike.wilson@startup.io',
        'emma.brown@university.edu',
        'alex.johnson@tech.com',
        'lisa.davis@design.co',
        'david.miller@finance.org',
        'anna.garcia@marketing.net'
    ];
    
    const subjects = [
        'Quarterly Report Review',
        'Meeting Follow-up',
        'Project Update Required',
        'Budget Approval Needed',
        'Team Building Event',
        'Client Presentation',
        'Code Review Request',
        'Holiday Schedule',
        'Training Session',
        'Performance Feedback'
    ];

    const labels = ['Work', 'Personal', 'Important', 'Urgent', 'Follow-up', 'Archive'];
    
    return {
        id: `email-${id}`,
        from: senders[Math.floor(Math.random() * senders.length)],
        subject: subjects[Math.floor(Math.random() * subjects.length)],
        body: `This is the body content for email ${id}. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.`,
        timestamp: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
        read: Math.random() > 0.3,
        starred: Math.random() > 0.8,
        labels: Math.random() > 0.5 ? [labels[Math.floor(Math.random() * labels.length)]] : []
    };
};

// Email API simulation with pagination
const fetchEmails = async (page: number, pageSize: number = 20): Promise<{ emails: Email[], hasMore: boolean }> => {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 500));
    
    const startId = page * pageSize;
    const emails = Array.from({ length: pageSize }, (_, i) => generateMockEmail(startId + i));
    
    // Simulate finite data (500 emails total)
    const hasMore = startId + pageSize < 500;
    
    return { emails, hasMore };
};

// Email actions simulation
const markEmailAsRead = async (emailId: string): Promise<void> => {
    await new Promise(resolve => setTimeout(resolve, 200));
};

const toggleEmailStar = async (emailId: string): Promise<void> => {
    await new Promise(resolve => setTimeout(resolve, 200));
};

// Virtual list hook for performance optimization
const useVirtualList = (emails: Email[], containerHeight: number, itemHeight: number) => {
    const [scrollTop, setScrollTop] = useState(0);
    
    const totalHeight = emails.length * itemHeight;
    const startIndex = Math.floor(scrollTop / itemHeight);
    const endIndex = Math.min(
        startIndex + Math.ceil(containerHeight / itemHeight) + 1,
        emails.length
    );
    
    const visibleItems = useMemo(() => {
        return emails.slice(startIndex, endIndex).map((email, index) => ({
            email,
            index: startIndex + index,
            offsetTop: (startIndex + index) * itemHeight
        }));
    }, [emails, startIndex, endIndex, itemHeight]);
    
    return {
        totalHeight,
        visibleItems,
        startIndex,
        endIndex,
        setScrollTop
    };
};

// Individual Email Item Component with React 19 optimistic updates
const EmailItem = memo(function EmailItem({ 
    email, 
    style, 
    onToggleRead, 
    onToggleStar 
}: {
    email: Email;
    style: React.CSSProperties;
    onToggleRead: (emailId: string) => void;
    onToggleStar: (emailId: string) => void;
}) {
    const [isPending, startTransition] = useTransition();
    
    // Optimistic state for read status
    const [optimisticRead, updateOptimisticRead] = useOptimistic(
        email.read,
        (state, newRead: boolean) => newRead
    );
    
    // Optimistic state for starred status
    const [optimisticStarred, updateOptimisticStarred] = useOptimistic(
        email.starred,
        (state, newStarred: boolean) => newStarred
    );
    
    const handleToggleRead = useCallback(() => {
        startTransition(() => {
            updateOptimisticRead(!optimisticRead);
            onToggleRead(email.id);
        });
    }, [email.id, optimisticRead, onToggleRead, updateOptimisticRead]);
    
    const handleToggleStar = useCallback(() => {
        startTransition(() => {
            updateOptimisticStarred(!optimisticStarred);
            onToggleStar(email.id);
        });
    }, [email.id, optimisticStarred, onToggleStar, updateOptimisticStarred]);
    
    const formatTimestamp = (timestamp: string) => {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const hours = Math.floor(diff / (1000 * 60 * 60));
        
        if (hours < 24) {
            return `${hours}h ago`;
        } else {
            const days = Math.floor(hours / 24);
            return `${days}d ago`;
        }
    };
    
    return (
        <div 
            style={{
                ...style,
                display: 'flex',
                alignItems: 'center',
                padding: '12px 16px',
                borderBottom: '1px solid #e1e5e9',
                backgroundColor: optimisticRead ? '#ffffff' : '#f8f9fa',
                cursor: 'pointer',
                transition: 'background-color 0.15s ease',
                opacity: isPending ? 0.7 : 1
            }}
            onClick={handleToggleRead}
        >
            {/* Star button */}
            <button
                onClick={(e) => {
                    e.stopPropagation();
                    handleToggleStar();
                }}
                style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '16px',
                    marginRight: '12px',
                    color: optimisticStarred ? '#ffd700' : '#ccc',
                    transition: 'color 0.15s ease'
                }}
                title={optimisticStarred ? 'Remove star' : 'Add star'}
            >
                ⭐
            </button>
            
            {/* Read indicator */}
            <div
                style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: optimisticRead ? 'transparent' : '#1976d2',
                    marginRight: '12px',
                    flexShrink: 0
                }}
            />
            
            {/* Email content */}
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span 
                        style={{ 
                            fontWeight: optimisticRead ? 'normal' : 'bold',
                            fontSize: '14px',
                            color: '#333',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            maxWidth: '200px'
                        }}
                    >
                        {email.from}
                    </span>
                    <span style={{ fontSize: '12px', color: '#666', flexShrink: 0 }}>
                        {formatTimestamp(email.timestamp)}
                    </span>
                </div>
                
                <div 
                    style={{ 
                        fontWeight: optimisticRead ? 'normal' : 'bold',
                        fontSize: '14px',
                        color: '#333',
                        marginBottom: '4px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                    }}
                >
                    {email.subject}
                </div>
                
                <div 
                    style={{ 
                        fontSize: '12px',
                        color: '#666',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                    }}
                >
                    {email.body}
                </div>
                
                {/* Labels */}
                {email.labels.length > 0 && (
                    <div style={{ marginTop: '4px' }}>
                        {email.labels.map((label, index) => (
                            <span
                                key={index}
                                style={{
                                    display: 'inline-block',
                                    fontSize: '10px',
                                    padding: '2px 6px',
                                    borderRadius: '10px',
                                    backgroundColor: '#e3f2fd',
                                    color: '#1976d2',
                                    marginRight: '4px'
                                }}
                            >
                                {label}
                            </span>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
});

// Main Email Client Component with infinite scroll and virtualization
const SmallEmailClient = () => {
    const [emails, setEmails] = useState<Email[]>([]);
    const [loading, setLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [page, setPage] = useState(0);
    const [error, setError] = useState<string | null>(null);
    
    // React 19 useTransition for non-blocking updates
    const [isPending, startTransition] = useTransition();
    
    // Refs for virtualization and infinite scroll
    const containerRef = useRef<HTMLDivElement>(null);
    const loadingRef = useRef<HTMLDivElement>(null);
    
    // Container dimensions for virtualization
    const containerHeight = 600; // Fixed height for demo
    const itemHeight = 120; // Approximate height per email item
    
    // Use our custom virtual list hook
    const { totalHeight, visibleItems, setScrollTop } = useVirtualList(
        emails, 
        containerHeight, 
        itemHeight
    );
    
    // Load more emails function
    const loadMoreEmails = useCallback(async () => {
        if (loading || !hasMore) return;
        
        setLoading(true);
        setError(null);
        
        try {
            const { emails: newEmails, hasMore: moreAvailable } = await fetchEmails(page);
            
            startTransition(() => {
                setEmails(prev => [...prev, ...newEmails]);
                setHasMore(moreAvailable);
                setPage(prev => prev + 1);
            });
        } catch (err) {
            setError('Failed to load emails. Please try again.');
            console.error('Error loading emails:', err);
        } finally {
            setLoading(false);
        }
    }, [page, loading, hasMore]);
    
    // Load initial emails
    useEffect(() => {
        loadMoreEmails();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    
    // Intersection Observer for infinite scroll
    useEffect(() => {
        if (!loadingRef.current || !hasMore || loading) return;
        
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    loadMoreEmails();
                }
            },
            { threshold: 0.1 }
        );
        
        observer.observe(loadingRef.current);
        
        return () => observer.disconnect();
    }, [hasMore, loading, loadMoreEmails]);
    
    // Handle scroll for virtualization
    const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
        const scrollTop = e.currentTarget.scrollTop;
        setScrollTop(scrollTop);
    }, [setScrollTop]);
    
    // Optimistic email actions
    const handleToggleRead = useCallback(async (emailId: string) => {
        // Update local state optimistically
        setEmails(prev => prev.map(email => 
            email.id === emailId 
                ? { ...email, read: !email.read }
                : email
        ));
        
        try {
            await markEmailAsRead(emailId);
        } catch (err) {
            // Revert on error
            setEmails(prev => prev.map(email => 
                email.id === emailId 
                    ? { ...email, read: !email.read }
                    : email
            ));
            console.error('Failed to update email read status:', err);
        }
    }, []);
    
    const handleToggleStar = useCallback(async (emailId: string) => {
        // Update local state optimistically
        setEmails(prev => prev.map(email => 
            email.id === emailId 
                ? { ...email, starred: !email.starred }
                : email
        ));
        
        try {
            await toggleEmailStar(emailId);
        } catch (err) {
            // Revert on error
            setEmails(prev => prev.map(email => 
                email.id === emailId 
                    ? { ...email, starred: !email.starred }
                    : email
            ));
            console.error('Failed to update email star status:', err);
        }
    }, []);
    
    // Email statistics
    const unreadCount = useMemo(() => 
        emails.filter(email => !email.read).length, 
        [emails]
    );
    
    const starredCount = useMemo(() => 
        emails.filter(email => email.starred).length, 
        [emails]
    );
    
    return (
        <div style={{ maxWidth: '800px', margin: '0 auto', padding: '20px' }}>
            {/* Header */}
            <div style={{ marginBottom: '20px', padding: '16px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
                <h1 style={{ margin: '0 0 12px 0', fontSize: '24px', color: '#333' }}>
                    Email Client
                </h1>
                <div style={{ display: 'flex', gap: '20px', fontSize: '14px', color: '#666' }}>
                    <span>📧 Total: {emails.length}</span>
                    <span>✉️ Unread: {unreadCount}</span>
                    <span>⭐ Starred: {starredCount}</span>
                    {isPending && <span style={{ color: '#1976d2' }}>🔄 Updating...</span>}
                </div>
            </div>
            
            {/* Email List Container */}
            <div 
                ref={containerRef}
                style={{
                    height: `${containerHeight}px`,
                    overflow: 'auto',
                    border: '1px solid #e1e5e9',
                    borderRadius: '8px',
                    backgroundColor: '#ffffff',
                    position: 'relative'
                }}
                onScroll={handleScroll}
            >
                {/* Virtual list container */}
                <div style={{ height: `${totalHeight}px`, position: 'relative' }}>
                    {visibleItems.map(({ email, offsetTop }) => (
                        <EmailItem
                            key={email.id}
                            email={email}
                            style={{
                                position: 'absolute',
                                top: `${offsetTop}px`,
                                left: 0,
                                right: 0,
                                height: `${itemHeight}px`
                            }}
                            onToggleRead={handleToggleRead}
                            onToggleStar={handleToggleStar}
                        />
                    ))}
                </div>
                
                {/* Loading indicator */}
                {hasMore && (
                    <div 
                        ref={loadingRef}
                        style={{
                            padding: '20px',
                            textAlign: 'center',
                            fontSize: '14px',
                            color: '#666'
                        }}
                    >
                        {loading ? (
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                <div 
                                    style={{
                                        width: '16px',
                                        height: '16px',
                                        border: '2px solid #e1e5e9',
                                        borderTop: '2px solid #1976d2',
                                        borderRadius: '50%',
                                        animation: 'spin 1s linear infinite'
                                    }}
                                />
                                Loading more emails...
                            </div>
                        ) : (
                            'Scroll to load more emails'
                        )}
                    </div>
                )}
                
                {/* End of list indicator */}
                {!hasMore && emails.length > 0 && (
                    <div style={{
                        padding: '20px',
                        textAlign: 'center',
                        fontSize: '14px',
                        color: '#666',
                        borderTop: '1px solid #e1e5e9'
                    }}>
                        🎉 You've reached the end of your emails!
                    </div>
                )}
                
                {/* Empty state */}
                {emails.length === 0 && !loading && !error && (
                    <div style={{
                        padding: '60px 20px',
                        textAlign: 'center',
                        color: '#666'
                    }}>
                        <div style={{ fontSize: '48px', marginBottom: '16px' }}>📭</div>
                        <div style={{ fontSize: '18px', marginBottom: '8px' }}>No emails found</div>
                        <div style={{ fontSize: '14px' }}>Your inbox is empty!</div>
                    </div>
                )}
            </div>
            
            {/* Error message */}
            {error && (
                <div style={{
                    marginTop: '16px',
                    padding: '12px',
                    backgroundColor: '#ffebee',
                    color: '#c62828',
                    borderRadius: '4px',
                    fontSize: '14px'
                }}>
                    ⚠️ {error}
                </div>
            )}
            
            {/* CSS for loading animation */}
            <style>{`
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
};

export default SmallEmailClient;