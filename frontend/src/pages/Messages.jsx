import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  MessageSquare, Send, ArrowLeft, Search, CheckCheck, Check,
  RefreshCw, Sparkles, Users, UserPlus, MapPin, ShieldCheck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../context/SocketContext';
import Navbar from '../components/Navbar';
import { PageSpinner, InlineAlert } from '../components/ui';
import {
  fetchConversationsApi,
  fetchChatContactsApi,
  startConversationApi,
  fetchMessagesApi,
  sendMessageApi,
  markConversationReadApi,
} from '../services/api';

export default function Messages() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { socket, isConnected, joinConversation, leaveConversation, sendTyping, refreshUnreadCounts } = useSocket();
  const location = useLocation();
  const navigate = useNavigate();

  const [conversations, setConversations] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [sidebarTab, setSidebarTab] = useState('chats'); // 'chats' | 'contacts'
  const [activeConversationId, setActiveConversationId] = useState(location.state?.conversationId || null);
  const [messages, setMessages] = useState([]);
  const [inputContent, setInputContent] = useState('');
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [startingUserId, setStartingUserId] = useState(null);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [typingUsers, setTypingUsers] = useState({});
  const [error, setError] = useState(null);

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const remoteTypingClearRef = useRef({});
  const activeConversationIdRef = useRef(activeConversationId);

  useEffect(() => {
    activeConversationIdRef.current = activeConversationId;
  }, [activeConversationId]);

  // Sync navigation state if user clicks a Message button while already on /messages or via route state
  useEffect(() => {
    if (location.state?.conversationId) {
      setActiveConversationId(location.state.conversationId);
      setSidebarTab('chats');
    }
  }, [location.state?.conversationId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadConversations = useCallback(async () => {
    try {
      setLoadingConversations(true);
      setError(null);
      const res = await fetchConversationsApi();
      if (res.success) {
        const list = res.data || [];
        setConversations(list);
        if (!activeConversationIdRef.current && list.length > 0 && window.innerWidth >= 768) {
          setActiveConversationId(list[0].id);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || t('messages.loadFailed', 'Failed to load conversations'));
    } finally {
      setLoadingConversations(false);
    }
  }, [t]);

  const loadContacts = useCallback(async () => {
    try {
      setLoadingContacts(true);
      const res = await fetchChatContactsApi();
      if (res.success) {
        setContacts(res.data || []);
      }
    } catch (err) {
      console.warn('Failed to load chat contacts:', err.message);
    } finally {
      setLoadingContacts(false);
    }
  }, []);

  const refreshAll = useCallback(() => {
    loadConversations();
    loadContacts();
  }, [loadConversations, loadContacts]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const loadMessages = useCallback(async (convId) => {
    if (!convId) return;
    try {
      setLoadingMessages(true);
      const res = await fetchMessagesApi(convId, { limit: 100 });
      if (res.success) {
        setMessages(res.data?.messages || []);
        setConversations((prev) => prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c)));
        refreshUnreadCounts();
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || t('messages.loadMessagesFailed', 'Failed to load messages'));
    } finally {
      setLoadingMessages(false);
      setTimeout(scrollToBottom, 50);
    }
  }, [refreshUnreadCounts, t]);

  // Load history whenever activeConversationId changes
  useEffect(() => {
    if (!activeConversationId) return;
    loadMessages(activeConversationId);
  }, [activeConversationId, loadMessages]);

  // Join socket room on conversation change AND whenever socket reconnects
  useEffect(() => {
    if (!activeConversationId || !isConnected) return;
    joinConversation(activeConversationId);
    return () => {
      leaveConversation(activeConversationId);
    };
  }, [activeConversationId, isConnected, joinConversation, leaveConversation]);

  // Real-time socket listeners
  useEffect(() => {
    if (!socket) return;

    const handleIncomingMessage = (incomingMsg, convIdFromPayload) => {
      const targetConvId = convIdFromPayload || incomingMsg.conversationId;

      if (targetConvId === activeConversationIdRef.current) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === incomingMsg.id)) return prev;
          return [...prev, incomingMsg];
        });
        setTimeout(scrollToBottom, 50);
        if (incomingMsg.senderId !== user?.id) {
          markConversationReadApi(targetConvId)
            .then(() => refreshUnreadCounts())
            .catch(() => {});
        }
      }

      setConversations((prev) => {
        const exists = prev.some((c) => c.id === targetConvId);
        if (!exists) {
          // Brand new conversation from another user: reload list to fetch participant metadata
          loadConversations();
          return prev;
        }
        const updated = prev.map((conv) => {
          if (conv.id !== targetConvId) return conv;
          const isCurrentActive = conv.id === activeConversationIdRef.current;
          return {
            ...conv,
            lastMessage: incomingMsg,
            unreadCount: isCurrentActive || incomingMsg.senderId === user?.id ? 0 : (conv.unreadCount || 0) + 1,
            updatedAt: incomingMsg.createdAt,
          };
        });
        return updated.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      });
    };

    const handleMessageNew = (newMsg) => handleIncomingMessage(newMsg, newMsg?.conversationId);
    const handleMessageReceived = ({ conversationId, message }) => {
      if (message) handleIncomingMessage(message, conversationId);
    };

    const handleMessagesRead = ({ conversationId, readBy }) => {
      if (readBy !== user?.id && conversationId === activeConversationIdRef.current) {
        setMessages((prev) => prev.map((msg) => (msg.senderId === user?.id ? { ...msg, isRead: true } : msg)));
      }
    };

    const handleTypingUser = ({ conversationId, userId }) => {
      if (conversationId === activeConversationIdRef.current && userId !== user?.id) {
        setTypingUsers((prev) => ({ ...prev, [conversationId]: true }));
        clearTimeout(remoteTypingClearRef.current[conversationId]);
        remoteTypingClearRef.current[conversationId] = setTimeout(() => {
          setTypingUsers((prev) => ({ ...prev, [conversationId]: false }));
        }, 3000);
      }
    };

    const handleTypingStop = ({ conversationId, userId }) => {
      if (conversationId === activeConversationIdRef.current && userId !== user?.id) {
        clearTimeout(remoteTypingClearRef.current[conversationId]);
        setTypingUsers((prev) => ({ ...prev, [conversationId]: false }));
      }
    };

    socket.on('message:new', handleMessageNew);
    socket.on('message:received', handleMessageReceived);
    socket.on('messages:read', handleMessagesRead);
    socket.on('typing:user', handleTypingUser);
    socket.on('typing:stop', handleTypingStop);

    return () => {
      socket.off('message:new', handleMessageNew);
      socket.off('message:received', handleMessageReceived);
      socket.off('messages:read', handleMessagesRead);
      socket.off('typing:user', handleTypingUser);
      socket.off('typing:stop', handleTypingStop);
    };
  }, [socket, user?.id, loadConversations, refreshUnreadCounts]);

  const handleStartChatWithContact = async (contact) => {
    if (!contact?.id) return;
    if (contact.existingConversationId) {
      setActiveConversationId(contact.existingConversationId);
      setSidebarTab('chats');
      return;
    }
    try {
      setStartingUserId(contact.id);
      setError(null);
      const res = await startConversationApi(contact.id);
      if (res.success && res.data) {
        const conv = res.data;
        setConversations((prev) => (prev.some((c) => c.id === conv.id) ? prev : [conv, ...prev]));
        setContacts((prev) =>
          prev.map((c) => (c.id === contact.id ? { ...c, existingConversationId: conv.id } : c))
        );
        setActiveConversationId(conv.id);
        setSidebarTab('chats');
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || t('messages.startFailed', 'Could not start conversation'));
    } finally {
      setStartingUserId(null);
    }
  };

  const handleInputChange = (e) => {
    setInputContent(e.target.value);
    if (activeConversationId) {
      sendTyping(activeConversationId, true);
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => sendTyping(activeConversationId, false), 1500);
    }
  };

  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    if (!inputContent.trim() || !activeConversationId || sendingMessage) return;
    const content = inputContent.trim();
    sendTyping(activeConversationId, false);
    try {
      setSendingMessage(true);
      setError(null);
      const res = await sendMessageApi(activeConversationId, content);
      if (res.success && res.data) {
        setInputContent('');
        setMessages((prev) => (prev.some((m) => m.id === res.data.id) ? prev : [...prev, res.data]));
        setTimeout(scrollToBottom, 50);
        setConversations((prev) =>
          prev
            .map((c) =>
              c.id === activeConversationId ? { ...c, lastMessage: res.data, updatedAt: res.data.createdAt } : c
            )
            .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
        );
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || t('messages.sendFailed', 'Failed to send message'));
    } finally {
      setSendingMessage(false);
    }
  };

  const activeConversation = conversations.find((c) => c.id === activeConversationId);
  const otherUser = activeConversation?.otherParticipant;

  const q = searchQuery.toLowerCase().trim();

  const filteredConversations = conversations.filter((c) => {
    if (!q) return true;
    const name = c.otherParticipant?.name || '';
    const farm = c.otherParticipant?.farmerProfile?.farmName || '';
    const biz = c.otherParticipant?.buyerProfile?.businessName || '';
    return name.toLowerCase().includes(q) || farm.toLowerCase().includes(q) || biz.toLowerCase().includes(q);
  });

  const filteredContacts = contacts.filter((c) => {
    if (!q) return true;
    const name = c.name || '';
    const farm = c.farmerProfile?.farmName || '';
    const biz = c.buyerProfile?.businessName || '';
    const district = c.farmerProfile?.district || c.buyerProfile?.district || '';
    const state = c.farmerProfile?.state || c.buyerProfile?.state || '';
    return (
      name.toLowerCase().includes(q) ||
      farm.toLowerCase().includes(q) ||
      biz.toLowerCase().includes(q) ||
      district.toLowerCase().includes(q) ||
      state.toLowerCase().includes(q)
    );
  });

  // Discoverable contacts that don't have an active thread yet (or when user switches to Contacts tab)
  const suggestedContacts = filteredContacts.filter((c) => !c.existingConversationId);

  const roleBadge = (role) => {
    if (role === 'FARMER') {
      return {
        label: t('auth.roleFarmer', 'Farmer'),
        cls: 'bg-lime-500/15 text-lime-700 dark:text-lime-400 border border-lime-500/30',
      };
    }
    if (role === 'ADMIN') {
      return {
        label: t('nav.admin', 'Admin'),
        cls: 'bg-warning-soft text-warning border border-warning-edge',
      };
    }
    return {
      label: t('auth.roleBuyer', 'Buyer'),
      cls: 'bg-info-soft text-info border border-info-edge',
    };
  };

  const relationLabel = (rel) => {
    if (rel === 'ORDER') return t('messages.relationOrder', 'Order Partner');
    if (rel === 'OFFER') return t('messages.relationOffer', 'Offer Negotiation');
    return null;
  };

  const fmt = (d) =>
    d ? new Date(d).toLocaleTimeString(i18n.language || undefined, { hour: '2-digit', minute: '2-digit' }) : '';

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <Navbar />

      <div className="flex-1 flex flex-col">
        <div className="max-w-7xl mx-auto w-full px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-20 md:pb-6 flex-1 flex flex-col fade-in">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-line mb-3 sm:mb-4">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-brand-50 dark:bg-brand-900/40 text-brand-800 dark:text-lime-400 border border-brand-200/50 dark:border-brand-800 flex items-center justify-center shadow-sm">
                <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <h1 className="text-lg sm:text-2xl font-extrabold text-ink font-heading tracking-tight">{t('messages.title')}</h1>
                <p className="text-[11px] sm:text-xs text-ink-muted">{t('messages.subtitle')}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold border ${
                  isConnected ? 'bg-success-soft text-success border-success-edge' : 'bg-warning-soft text-warning border-warning-edge'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-success animate-pulse' : 'bg-warning'}`} />
                <span className="hidden sm:inline">
                  {isConnected ? t('common.liveDirectLink', 'Live Direct Link') : t('common.connecting', 'Connecting...')}
                </span>
                <span className="sm:hidden">
                  {isConnected ? t('common.live', 'Live') : t('common.connecting', 'Connecting')}
                </span>
              </span>
              <button
                type="button"
                onClick={refreshAll}
                className="w-9 h-9 flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-muted rounded-xl border border-line transition-colors cursor-pointer"
                title={t('common.refresh')}
              >
                <RefreshCw className={`w-4 h-4 ${loadingConversations || loadingContacts ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {error && <InlineAlert type="error" message={error} onDismiss={() => setError(null)} className="mb-4" />}

          {/* Two-pane */}
          <div className="flex-1 bg-surface border border-line rounded-2xl overflow-hidden flex flex-col md:flex-row min-h-0 h-[calc(100dvh-200px)] md:h-[calc(100vh-230px)] shadow-card">
            {/* Left: conversation + contacts sidebar */}
            <div
              className={`w-full md:w-80 lg:w-96 border-r border-line flex flex-col bg-surface-muted/30 min-h-0 ${
                activeConversationId ? 'hidden md:flex' : 'flex'
              }`}
            >
              {/* Search & Chats/Contacts Tabs */}
              <div className="p-3.5 border-b border-line bg-surface space-y-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder={t('messages.searchPlaceholder')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-10 pl-9 pr-3 bg-surface-muted border border-line rounded-xl text-base sm:text-xs text-ink placeholder:text-ink-subtle focus:outline-none focus:border-brand-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-1.5 p-1 bg-surface-muted rounded-xl border border-line">
                  <button
                    type="button"
                    onClick={() => setSidebarTab('chats')}
                    className={`h-8 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      sidebarTab === 'chats'
                        ? 'bg-brand-800 text-white shadow-xs'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{t('messages.chatsTab', 'Chats')}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${sidebarTab === 'chats' ? 'bg-white/20 text-white' : 'bg-surface-sunken text-ink-muted'}`}>
                      {conversations.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSidebarTab('contacts')}
                    className={`h-8 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      sidebarTab === 'contacts'
                        ? 'bg-brand-800 text-white shadow-xs'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>{t('messages.contactsTab', 'Traders')}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${sidebarTab === 'contacts' ? 'bg-white/20 text-white' : 'bg-surface-sunken text-ink-muted'}`}>
                      {contacts.length}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-line/60">
                {sidebarTab === 'chats' ? (
                  loadingConversations ? (
                    <div className="py-12 flex flex-col items-center gap-2 text-xs text-ink-muted">
                      <RefreshCw className="w-5 h-5 animate-spin text-brand-700 dark:text-lime-400" />
                      {t('common.loading')}
                    </div>
                  ) : (
                    <>
                      {/* Existing Conversations */}
                      {filteredConversations.map((conv) => {
                        const other = conv.otherParticipant;
                        const isActive = conv.id === activeConversationId;
                        const lastMsg = conv.lastMessage;
                        const isUnread = (conv.unreadCount || 0) > 0;
                        const badge = roleBadge(other?.role);
                        return (
                          <button
                            key={conv.id}
                            type="button"
                            onClick={() => setActiveConversationId(conv.id)}
                            className={`w-full text-left p-4 transition-all flex items-start gap-3 cursor-pointer ${
                              isActive
                                ? 'bg-brand-50/80 dark:bg-brand-900/40 border-l-4 border-brand-800 dark:border-lime-400'
                                : 'hover:bg-surface-muted/60 border-l-4 border-transparent'
                            }`}
                          >
                            <div className="relative shrink-0">
                              <div className="w-11 h-11 rounded-xl bg-brand-800 text-white flex items-center justify-center font-bold text-sm uppercase shadow-sm">
                                {other?.name ? other.name.slice(0, 2) : 'U'}
                              </div>
                              {isConnected && (
                                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-lime-500 border-2 border-surface rounded-full" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between mb-0.5">
                                <span className="text-xs font-bold text-ink truncate font-heading">{other?.name || 'User'}</span>
                                <span className="text-[10px] text-ink-subtle shrink-0 font-medium">
                                  {lastMsg?.createdAt ? fmt(lastMsg.createdAt) : ''}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 mb-1.5">
                                <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase ${badge.cls}`}>
                                  {badge.label}
                                </span>
                                <span className="text-[11px] text-ink-muted truncate">
                                  {other?.farmerProfile?.farmName || other?.buyerProfile?.businessName || ''}
                                </span>
                              </div>
                              <div className="flex items-center justify-between">
                                <p className={`text-xs truncate ${isUnread ? 'font-bold text-ink' : 'text-ink-muted'}`}>
                                  {lastMsg?.senderId === user?.id && (
                                    <span className="text-ink-subtle font-medium">{t('messages.youPrefix', 'You: ')}</span>
                                  )}
                                  {lastMsg?.content || t('messages.startPrompt', 'Tap to send a message')}
                                </p>
                                {isUnread && (
                                  <span className="ml-1.5 min-w-[18px] h-[18px] px-1 bg-brand-800 dark:bg-lime-500 text-white dark:text-brand-950 text-[10px] font-extrabold rounded-full flex items-center justify-center shrink-0">
                                    {conv.unreadCount}
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>
                        );
                      })}

                      {/* Discoverable Traders right below when no chats yet or searching */}
                      {(filteredConversations.length === 0 || q) && suggestedContacts.length > 0 && (
                        <div className="bg-surface">
                          <div className="px-4 py-2.5 bg-surface-muted/70 border-y border-line flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-brand-800 dark:text-lime-400 flex items-center gap-1.5">
                              <UserPlus className="w-3.5 h-3.5" />
                              {t('messages.startNewChat', 'Start a New Chat')}
                            </span>
                            <span className="text-[10px] text-ink-subtle font-mono">{suggestedContacts.length}</span>
                          </div>
                          {suggestedContacts.slice(0, 8).map((contact) => (
                            <ContactRow
                              key={contact.id}
                              contact={contact}
                              roleBadge={roleBadge}
                              relationLabel={relationLabel}
                              starting={startingUserId === contact.id}
                              onSelect={() => handleStartChatWithContact(contact)}
                              t={t}
                            />
                          ))}
                        </div>
                      )}

                      {filteredConversations.length === 0 && suggestedContacts.length === 0 && !loadingContacts && (
                        <div className="py-12 px-6 text-center text-xs text-ink-muted space-y-2">
                          <MessageSquare className="w-6 h-6 mx-auto text-ink-subtle" />
                          <p className="font-semibold text-ink">{t('messages.noConversations')}</p>
                          <p>{t('messages.noConversationsDesc')}</p>
                          <button
                            type="button"
                            onClick={() => navigate('/marketplace')}
                            className="mt-2 px-4 py-2 bg-brand-800 hover:bg-brand-900 text-white text-xs font-bold rounded-xl cursor-pointer shadow-sm"
                          >
                            {t('footer.browseProduce')}
                          </button>
                        </div>
                      )}
                    </>
                  )
                ) : loadingContacts ? (
                  <div className="py-12 flex flex-col items-center gap-2 text-xs text-ink-muted">
                    <RefreshCw className="w-5 h-5 animate-spin text-brand-700 dark:text-lime-400" />
                    {t('common.loading')}
                  </div>
                ) : filteredContacts.length === 0 ? (
                  <div className="py-12 px-6 text-center text-xs text-ink-muted space-y-2">
                    <Users className="w-6 h-6 mx-auto text-ink-subtle" />
                    <p className="font-semibold text-ink">{t('messages.noContactsFound', 'No matching traders found')}</p>
                    <p>{t('messages.noContactsDesc', 'Try clearing your search or browse the marketplace to connect with farmers.')}</p>
                  </div>
                ) : (
                  filteredContacts.map((contact) => (
                    <ContactRow
                      key={contact.id}
                      contact={contact}
                      roleBadge={roleBadge}
                      relationLabel={relationLabel}
                      starting={startingUserId === contact.id}
                      onSelect={() => handleStartChatWithContact(contact)}
                      t={t}
                    />
                  ))
                )}
              </div>
            </div>

            {/* Right: active chat */}
            <div className={`flex-1 flex flex-col bg-surface min-h-0 ${!activeConversationId ? 'hidden md:flex' : 'flex'}`}>
              {activeConversation ? (
                <>
                  {/* Chat header */}
                  <div className="px-4 sm:px-5 py-3.5 border-b border-line bg-surface-muted/40 flex items-center justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => setActiveConversationId(null)}
                        className="md:hidden p-1.5 text-ink-muted hover:text-ink rounded-lg hover:bg-surface-muted cursor-pointer shrink-0"
                        aria-label={t('common.back', 'Back')}
                      >
                        <ArrowLeft className="w-5 h-5" />
                      </button>
                      <div className="w-10 h-10 rounded-xl bg-brand-800 text-white flex items-center justify-center font-bold text-sm uppercase shrink-0 shadow-sm">
                        {otherUser?.name ? otherUser.name.slice(0, 2) : 'U'}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-ink font-heading truncate">{otherUser?.name}</span>
                          <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase shrink-0 ${roleBadge(otherUser?.role).cls}`}>
                            {roleBadge(otherUser?.role).label}
                          </span>
                        </div>
                      <p className="text-xs sm:text-sm text-ink-muted truncate">
                        {[
                          otherUser?.farmerProfile?.farmName || otherUser?.buyerProfile?.businessName,
                          otherUser?.farmerProfile?.district || otherUser?.buyerProfile?.district,
                        ]
                          .filter(Boolean)
                          .join(' · ') || otherUser?.email}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!isConnected && (
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-warning-soft text-warning border border-warning-edge">
                        {t('messages.offlineFallback', 'Reconnecting (REST active)')}
                      </span>
                    )}
                    {typingUsers[activeConversationId] && (
                      <div className="flex items-center gap-1.5 text-xs text-brand-800 dark:text-lime-400 font-semibold shrink-0">
                        <Sparkles className="w-3.5 h-3.5 text-lime-500" /> {t('messages.typing')}
                      </div>
                    )}
                  </div>
                </div>

                  {/* Messages */}
                  <div className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-3 bg-canvas">
                    {loadingMessages ? (
                      <PageSpinner message={t('common.loading')} />
                    ) : messages.length === 0 ? (
                      <div className="py-12 text-center text-xs text-ink-muted space-y-2">
                        <MessageSquare className="w-7 h-7 mx-auto text-brand-700 dark:text-lime-400 opacity-75" />
                        <p className="font-semibold text-ink text-sm">{t('messages.noMessagesYet', 'No messages yet')}</p>
                        <p>{t('messages.startChatHint', { name: otherUser?.name || t('messages.trader', 'trader'), defaultValue: `Say hello to ${otherUser?.name || 'trader'} below to start discussing harvests & pricing.` })}</p>
                      </div>
                    ) : (
                      messages.map((msg, idx) => {
                        const isMe = msg.senderId === user?.id;
                        const msgDay = msg.createdAt ? new Date(msg.createdAt).toDateString() : '';
                        const prevDay = idx > 0 && messages[idx - 1].createdAt
                          ? new Date(messages[idx - 1].createdAt).toDateString()
                          : '';
                        const showDateDivider = msgDay && msgDay !== prevDay;
                        const todayStr = new Date().toDateString();
                        const yesterdayStr = new Date(Date.now() - 86400000).toDateString();
                        const dateLabel =
                          msgDay === todayStr
                            ? t('common.today', 'Today')
                            : msgDay === yesterdayStr
                            ? t('common.yesterday', 'Yesterday')
                            : new Date(msg.createdAt).toLocaleDateString(i18n.language || undefined, {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              });

                        return (
                          <React.Fragment key={msg.id}>
                            {showDateDivider && (
                              <div className="flex items-center justify-center my-2">
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-subtle bg-surface-muted px-2.5 py-0.5 rounded-full border border-line">
                                  {dateLabel}
                                </span>
                              </div>
                            )}
                            <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                              <div
                                className={`max-w-[82%] sm:max-w-md rounded-xl px-3.5 py-2.5 text-sm leading-relaxed break-words shadow-xs ${
                                  isMe
                                    ? 'bg-brand-800 text-white rounded-br-none'
                                    : 'bg-surface text-ink border border-line rounded-bl-none'
                                }`}
                              >
                                <p className="whitespace-pre-wrap">{msg.content}</p>
                              </div>
                              <div
                                className={`flex items-center gap-1 mt-1 text-[10px] text-ink-subtle px-1 ${
                                  isMe ? 'justify-end' : 'justify-start'
                                }`}
                              >
                                <span>{fmt(msg.createdAt)}</span>
                                {isMe &&
                                  (msg.isRead ? (
                                    <CheckCheck className="w-3.5 h-3.5 text-lime-500" title="Read" />
                                  ) : (
                                    <Check className="w-3.5 h-3.5 text-ink-subtle" title="Delivered" />
                                  ))}
                              </div>
                            </div>
                          </React.Fragment>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Composer */}
                  <form
                    onSubmit={handleSendMessage}
                    className="p-3.5 border-t border-line bg-surface flex items-center gap-2.5"
                  >
                    <input
                      type="text"
                      placeholder={t('messages.typePlaceholder', { name: otherUser?.name || 'trader' })}
                      value={inputContent}
                      onChange={handleInputChange}
                      disabled={sendingMessage}
                      className="flex-1 h-11 px-4 bg-surface-muted border border-line rounded-xl text-base md:text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:border-brand-500 disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={!inputContent.trim() || sendingMessage}
                      aria-label={t('messages.send', 'Send')}
                      className="w-11 h-11 bg-lime-500 hover:bg-lime-400 text-brand-950 font-bold disabled:bg-surface-sunken disabled:text-ink-subtle rounded-xl transition-all shadow-md flex items-center justify-center shrink-0 cursor-pointer disabled:cursor-not-allowed active:scale-[0.98]"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-ink-muted">
                  <div className="w-14 h-14 rounded-2xl bg-surface-muted text-ink-subtle flex items-center justify-center mb-3 border border-line">
                    <MessageSquare className="w-7 h-7 text-brand-800 dark:text-lime-400" />
                  </div>
                  <h3 className="text-base font-bold text-ink mb-1 font-heading">{t('messages.selectConversation')}</h3>
                  <p className="text-xs max-w-xs">{t('messages.selectConversationDesc')}</p>
                  {contacts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSidebarTab('contacts')}
                      className="mt-4 px-4 py-2 bg-brand-800 hover:bg-brand-900 text-white text-xs font-bold rounded-xl cursor-pointer shadow-sm inline-flex items-center gap-1.5"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      {t('messages.browseTraders', 'Browse Traders to Message')}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ContactRow({ contact, roleBadge, relationLabel, starting, onSelect, t }) {
  const badge = roleBadge(contact.role);
  const rel = relationLabel(contact.relation);
  const org = contact.farmerProfile?.farmName || contact.buyerProfile?.businessName || '';
  const loc = [
    contact.farmerProfile?.district || contact.buyerProfile?.district,
    contact.farmerProfile?.state || contact.buyerProfile?.state,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={starting}
      className="w-full text-left p-3.5 hover:bg-surface-muted/60 transition-colors flex items-center gap-3 cursor-pointer disabled:opacity-60"
    >
      <div className="w-10 h-10 rounded-xl bg-brand-700/15 dark:bg-brand-900/60 text-brand-800 dark:text-lime-400 border border-brand-200/60 dark:border-brand-800 flex items-center justify-center font-bold text-xs uppercase shrink-0">
        {contact.name ? contact.name.slice(0, 2) : 'U'}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold text-ink truncate font-heading">{contact.name}</span>
          {contact.isVerified && <ShieldCheck className="w-3.5 h-3.5 text-success shrink-0" />}
        </div>
        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
          <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase ${badge.cls}`}>{badge.label}</span>
          {rel && (
            <span className="text-[9px] px-1.5 py-0.2 rounded font-semibold bg-brand-50 dark:bg-brand-950 text-brand-800 dark:text-lime-400 border border-brand-200/60 dark:border-brand-800">
              {rel}
            </span>
          )}
        </div>
        {(org || loc) && (
          <div className="text-[11px] text-ink-muted truncate mt-0.5 flex items-center gap-1">
            {org && <span className="truncate">{org}</span>}
            {org && loc && <span>•</span>}
            {loc && (
              <span className="inline-flex items-center gap-0.5 truncate">
                <MapPin className="w-2.5 h-2.5 shrink-0" />
                {loc}
              </span>
            )}
          </div>
        )}
      </div>
      <span className="text-[11px] font-bold text-brand-800 dark:text-lime-400 shrink-0 px-2.5 py-1 rounded-lg bg-brand-50 dark:bg-brand-900/40 border border-brand-200/60 dark:border-brand-800">
        {starting ? '...' : contact.existingConversationId ? t('messages.openChat', 'Chat') : t('messages.messageBtn', 'Message')}
      </span>
    </button>
  );
}
