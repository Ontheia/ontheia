/*
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 Wolfgang Brangl <https://ontheia.ai>
 *
 * This file is part of Ontheia.
 *
 * Ontheia is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * Ontheia is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with Ontheia.  If not, see <https://www.gnu.org/licenses/>.
 *
 * For commercial licensing inquiries, please see LICENSE-COMMERCIAL.md
 * or contact https://ontheia.ai
 */
import { useMemo, useState, useEffect, useCallback, useRef } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate, useLocation } from "react-router-dom"
import {
  ChevronDown,
  LogOut,
  MessageCircle,
  Inbox,
  MoreHorizontal,
  Search,
  Settings,
  Trash2,
  User,
  BookOpen,
  CalendarClock,
  ExternalLink,
  Square,
  CornerDownLeft,
} from "lucide-react"

import { useChatSidebar } from "@/context/chat-sidebar-context"
import { NavProjects } from "@/components/nav-projects"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuAction,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import LogoOntheia from '@/assets/logo_anima_trans_60x60.png'
import {
  deleteChat,
  listProjects,
  type ProjectEntry,
  createProject,
  deleteProject,
  moveChatProject,
  updateProject,
  renameChat,
  stopRun
} from "../lib/api"
import { useAuth } from "@/context/auth-context"
import { useInboxCount } from "@/hooks/use-inbox-count"
import { CHAT_SEARCH_MIN_CHARS as SEARCH_MIN_CHARS } from "@/lib/api"

const SIDEBAR_WIDTH = "17rem"
const SIDEBAR_WIDTH_ICON = "3rem"

export function AppSidebar(props: React.ComponentProps<typeof Sidebar>) {
  const { t, i18n } = useTranslation(['sidebar', 'common', 'auth'])
  const navigate = useNavigate()
  const location = useLocation()
  const sidebar = useSidebar()
  const { isMobile } = sidebar
  const { messages: historyEntries, limits, activeChatId, removeChat, refreshChats, upsertMessage, activeRunByChatId } = useChatSidebar()
  const { logout, user } = useAuth()
  const isCollapsed = sidebar.state === "collapsed"
  const inboxCount = useInboxCount(Boolean(user))
  const [projectsOpen, setProjectsOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [projects, setProjects] = useState<ProjectEntry[]>([])
  const [deleteProjectState, setDeleteProjectState] = useState<{ id: string; name: string; deleteChats: boolean } | null>(null)
  const [renameProjectState, setRenameProjectState] = useState<{ id: string; name: string } | null>(null)
  const [renameProjectName, setRenameProjectName] = useState("")
  const [renameChatState, setRenameChatState] = useState<{ id: string; name: string } | null>(null)
  const [renameChatName, setRenameChatName] = useState("")
  const [createProjectOpen, setCreateProjectOpen] = useState(false)
  const [createProjectName, setCreateProjectName] = useState("")
  const [showBrandingSubtext, setShowBrandingSubtext] = useState(true)

  const createProjectInputRef = useRef<HTMLInputElement>(null)
  const renameProjectInputRef = useRef<HTMLInputElement>(null)
  const renameChatInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowBrandingSubtext(false)
    }, 10000)
    return () => clearTimeout(timer)
  }, [])

  const handleNewChat = () => {
    const chatId = Date.now().toString()
    navigate(`/chat/${chatId}`)
  }

  // The search field and the content search's hit list share the term: on
  // /search the field shows the term from the address (also after "Back"), and
  // leaving the hit list for a chat clears it, so the sidebar is not left
  // filtered by a term that only belonged to the search.
  const previousPathRef = useRef(location.pathname)
  useEffect(() => {
    const previous = previousPathRef.current
    previousPathRef.current = location.pathname
    if (location.pathname.startsWith('/search')) {
      const term = new URLSearchParams(location.search).get('q') ?? ''
      setSearchQuery(term)
    } else if (previous.startsWith('/search') && location.pathname.startsWith('/chat')) {
      setSearchQuery('')
    }
  }, [location.pathname, location.search])

  // Enter or the button next to the search field: search the chats' content.
  // Typing alone keeps filtering the sidebar by title.
  const contentSearchReady = searchQuery.trim().length >= SEARCH_MIN_CHARS
  const runContentSearch = () => {
    const term = searchQuery.trim()
    if (term.length < SEARCH_MIN_CHARS) return
    navigate(`/search?q=${encodeURIComponent(term)}`)
    if (isMobile) sidebar.setOpenMobile(false)
  }

  const handleChatSelect = (chatId: string) => {
    const targetChatId = chatId || 'demo'
    if (location.pathname !== `/chat/${targetChatId}`) {
      navigate(`/chat/${targetChatId}`)
    }
  }

  const handleStopChatRun = async (chatId: string) => {
    const runId = activeRunByChatId[chatId]
    if (!runId) return
    try {
      await stopRun(runId)
    } catch (error) {
      // 404 = nicht (mehr) stoppbar, 403 = nicht der eigene Run — das
      // 5-s-Polling klärt den Endzustand, hier still bleiben.
      console.warn('Failed to stop run from chat list', runId, error)
    }
  }

  const handleDeleteChat = async (
    event: React.MouseEvent<HTMLButtonElement>,
    chatId: string
  ) => {
    event.preventDefault()
    event.stopPropagation()
    try {
      await deleteChat(chatId)
      removeChat(chatId)
      if (activeChatId === chatId) {
        navigate('/chat')
      }
    } catch (error) {
      console.error(t('deleteChatError', { ns: 'sidebar' }), error)
    }
  }

  const handleDeleteProjectChat = async (chatId: string) => {
    try {
      await deleteChat(chatId)
      removeChat(chatId)
      if (activeChatId === chatId) {
        navigate('/chat')
      }
      await refreshChats()
    } catch (error) {
      console.error(t('deleteChatError', { ns: 'sidebar' }), error)
    }
  }

  const handleLogout = async () => {
    try {
      await logout()
      navigate("/login")
    } catch (error) {
      console.error(t('loginFailed', { ns: 'auth' }) || 'Logout failed', error)
    }
  }

  const displayName =
    user && typeof user === "object"
      ? user.name && user.name.trim().length > 0
        ? user.name
        : user.email
      : t('logout', { ns: 'sidebar' })
  const userEmail = user && typeof user === "object" ? user.email : ""
  const userInitials =
    displayName && displayName.length > 1
      ? displayName
          .split(" ")
          .map((part) => part.charAt(0).toUpperCase())
          .join("")
          .slice(0, 2)
      : "U"

  const filteredEntries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return historyEntries
    return historyEntries.filter(
      (entry) =>
        entry.preview.toLowerCase().includes(query) ||
        entry.id.toLowerCase().includes(query)
    )
  }, [historyEntries, searchQuery])

  // The limit applies to each group on its own: the history and every project
  // folder show their newest entries. A search shows every hit.
  const searching = searchQuery.trim().length > 0
  const groupLimit = searching ? undefined : limits.messages
  const filteredHistory = useMemo(() => {
    const history = filteredEntries.filter((entry) => !entry.projectId)
    return groupLimit ? history.slice(0, groupLimit) : history
  }, [filteredEntries, groupLimit])

  const buildProjectTree = useCallback(() => {
    const map = new Map<string, any>()
    const roots: any[] = []

    projects.forEach((proj) => {
      map.set(proj.id, { id: proj.id, name: proj.name, type: "folder" as const, children: [] })
    })

    map.forEach((node, id) => {
      const proj = projects.find((p) => p.id === id)
      if (proj?.parent_id && map.has(proj.parent_id)) {
        map.get(proj.parent_id).children.push(node)
      } else {
        roots.push(node)
      }
    })

    filteredEntries
      .filter((chat) => chat.projectId)
      .forEach((chat) => {
        const parent = chat.projectId ? map.get(chat.projectId) : null
        if (parent) {
          parent.children.push({
            id: chat.id,
            name: chat.preview,
            type: "item" as const,
            url: `/chat/${chat.id}`,
          })
        }
      })

    return roots
  }, [projects, filteredEntries])

  useEffect(() => {
    let cancelled = false
    const loadProjects = async () => {
      try {
        const data = await listProjects()
        if (!cancelled) {
          setProjects(data)
        }
      } catch (error) {
        console.error(t('projectsLoadError', { ns: 'sidebar' }), error)
      }
    }
    void loadProjects()
    return () => {
      cancelled = true
    }
  }, [t])

  const handleCreateProject = async () => {
    setCreateProjectName("")
    setCreateProjectOpen(true)
  }

  const handleDeleteProject = async (name: string, id?: string, deleteChats?: boolean) => {
    if (!id) return
    setDeleteProjectState({ id, name, deleteChats: Boolean(deleteChats) })
  }

  const handleMoveChat = async (chatId: string, projectId: string | null) => {
    try {
      await moveChatProject(chatId, projectId)
      await refreshChats()
    } catch (error) {
      console.error(t('moveChatError', { ns: 'sidebar' }), error)
    }
  }

  const handleRenameChat = async (name: string, id: string) => {
    setRenameChatState({ id, name })
    setRenameChatName(name)
  }

  const handleCreateProjectChat = (projectId: string) => {
    const chatId = Date.now().toString()
    upsertMessage({
      id: chatId,
      preview: t('newChat', { ns: 'sidebar' }),
      timestamp: new Date().toISOString(),
      projectId
    })
    navigate(`/chat/${chatId}`)
  }

  const projectTree = useMemo(() => buildProjectTree(), [buildProjectTree])
  const flattenedProjects = useMemo(() => {
    const result: { id: string; name: string }[] = []
    const walk = (nodes: any[], prefix = '') => {
      nodes.forEach((n) => {
        const label = prefix ? `${prefix} / ${n.name}` : n.name
        result.push({ id: n.id, name: label })
        if (Array.isArray(n.children) && n.children.length > 0) {
          walk(n.children.filter((c: any) => c.type === 'folder'), label)
        }
      })
    }
    walk(projectTree)
    return result
  }, [projectTree])

  const handleRenameProject = async (name: string, id: string) => {
    setRenameProjectState({ id, name })
    setRenameProjectName(name)
  }

  // Save handlers for the sidebar text-input modals, shared by the dialog's
  // action button and the input's Enter key so they can be confirmed without
  // reaching for the mouse.
  const submitCreateProject = async () => {
    const name = createProjectName.trim()
    if (!name) {
      setCreateProjectOpen(false)
      return
    }
    try {
      await createProject({ name })
      const updated = await listProjects()
      setProjects(updated)
      await refreshChats()
    } catch (error) {
      console.error(t('projectCreateError', { ns: 'sidebar' }), error)
    } finally {
      setCreateProjectOpen(false)
      setCreateProjectName("")
    }
  }

  const submitRenameProject = async () => {
    if (!renameProjectState) return
    const next = renameProjectName.trim()
    if (!next) {
      setRenameProjectState(null)
      return
    }
    try {
      await updateProject(renameProjectState.id, { name: next })
      const updated = await listProjects()
      setProjects(updated)
    } catch (error) {
      console.error(t('projectRenameError', { ns: 'sidebar' }), error)
    } finally {
      setRenameProjectState(null)
    }
  }

  const submitRenameChat = async () => {
    if (!renameChatState) return
    const next = renameChatName.trim()
    if (!next) {
      setRenameChatState(null)
      return
    }
    try {
      await renameChat(renameChatState.id, next)
      await refreshChats()
    } catch (error) {
      console.error(t('chatRenameError', { ns: 'sidebar' }), error)
    } finally {
      setRenameChatState(null)
    }
  }

  // Confirms a modal on Enter, unless an IME composition is in progress.
  const submitOnEnter = (submit: () => void) => (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault()
      submit()
    }
  }

  // Focus the text input when a modal opens; Radix AlertDialog would otherwise
  // default focus to the Cancel button.
  const focusInputOnOpen = (ref: React.RefObject<HTMLInputElement | null>) => (e: Event) => {
    e.preventDefault()
    ref.current?.focus()
  }

  const handleMoveProject = async (name: string, id: string, targetId: string | null) => {
    try {
      await updateProject(id, { parent_id: targetId ?? null })
      const updated = await listProjects()
      setProjects(updated)
    } catch (error) {
      console.error(t('moveProjectError', { ns: 'sidebar' }), error)
    }
  }

  useEffect(() => {
    const current = isCollapsed ? SIDEBAR_WIDTH_ICON : SIDEBAR_WIDTH
    if (typeof document !== 'undefined') {
      document.documentElement.style.setProperty('--sidebar-width-current', current)
    }
  }, [isCollapsed])

  return (
    <Sidebar collapsible="icon" className="primary-app-sidebar" {...props}>
      <SidebarHeader className="pt-4 pb-6 px-4">
        <div className="flex flex-col gap-2">
          <div className={cn("flex items-center", isCollapsed ? "justify-center" : "gap-3")}>
            <img src={LogoOntheia} alt="Ontheia Logo" className="sidebar-logo-image" />
            {!isCollapsed && (
              <div className="sidebar-logo-text flex flex-col text-sm font-semibold leading-tight">
                <span className="sidebar-logo-primary">Ontheia</span>
              </div>
            )}
          </div>
          {!isCollapsed && (
            <div className={cn(
              "flex flex-col text-sm font-semibold leading-tight transition-opacity duration-1000 ease-in-out",
              showBrandingSubtext ? "opacity-100" : "opacity-0"
            )}>
              <span className="sidebar-logo-sub text-[11px] font-medium text-muted-foreground leading-none tracking-wider">
                Enterprise Multi-Agent Orchestration
              </span>
              <span className="text-[11px] font-normal text-sky-400/60 italic mt-1.5">
                Build, Connect, Orchestrate.
              </span>
            </div>
          )}
        </div>
        <SidebarMenu className="mt-4">
          <SidebarMenuItem>
            <SidebarMenuButton 
              onClick={handleNewChat}
              className={cn(isCollapsed && "justify-center")}
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {!isCollapsed && <span>{t('newChat', { ns: 'sidebar' })}</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={() => navigate("/inbox")}
              isActive={location.pathname.startsWith("/inbox")}
              className={cn(isCollapsed && "justify-center")}
              aria-label={
                inboxCount.open > 0
                  ? `${t('inbox', { ns: 'sidebar' })} – ${t('inboxOpenCount', { ns: 'sidebar', count: inboxCount.open })}`
                  : t('inbox', { ns: 'sidebar' })
              }
            >
              <span className="relative">
                <Inbox className="h-4 w-4" aria-hidden="true" />
                {isCollapsed && inboxCount.open > 0 && (
                  <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-sky-400" aria-hidden="true" />
                )}
              </span>
              {!isCollapsed && <span>{t('inbox', { ns: 'sidebar' })}</span>}
              {!isCollapsed && inboxCount.open > 0 && (
                <span className="ml-auto rounded-full bg-sky-500/20 px-2 py-0.5 text-[0.65rem] font-medium text-sky-100 tabular-nums">
                  {inboxCount.open > 99 ? '99+' : inboxCount.open}
                </span>
              )}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        {!isCollapsed && (
          <SidebarMenu>
            <SidebarMenuItem>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <Input
                  className="pl-8 pr-9 h-9 sidebar-search-input"
                  placeholder={t('searchPlaceholder', { ns: 'sidebar' })}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      runContentSearch()
                    }
                  }}
                />
                {searchQuery.trim().length > 0 && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        className="sidebar-search-submit"
                        onClick={runContentSearch}
                        disabled={!contentSearchReady}
                        aria-label={t('searchContent', { ns: 'sidebar' })}
                      >
                        <CornerDownLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="right">
                      {contentSearchReady
                        ? t('searchContent', { ns: 'sidebar' })
                        : t('searchContentMin', { ns: 'sidebar', min: SEARCH_MIN_CHARS })}
                    </TooltipContent>
                  </Tooltip>
                )}
              </div>
            </SidebarMenuItem>
          </SidebarMenu>
        )}
      </SidebarHeader>

      <SidebarContent>
        {!isCollapsed && (
        <>
        <SidebarGroup>
          <SidebarGroupLabel className="sidebar-section-label flex items-center gap-2">
            <button
              type="button"
              className="sidebar-collapse-btn text-sm font-medium inline-flex items-center gap-1"
              onClick={() => setProjectsOpen((prev) => !prev)}
            >
              <ChevronDown
                className={`h-4 w-4 transition-transform ${projectsOpen ? '' : '-rotate-90'}`}
                aria-hidden="true"
              />
              <span>{t('projects', { ns: 'sidebar' })}</span>
            </button>
          </SidebarGroupLabel>
          {projectsOpen && (
            <SidebarGroupContent>
              <div className="flex flex-col gap-1">
                <NavProjects
                  projects={projectTree}
                  onCreate={handleCreateProject}
                onDelete={(name, id) => handleDeleteProject(name, id, false)}
                onDeleteWithChats={(name, id) => handleDeleteProject(name, id, true)}
                onRename={handleRenameProject}
                onMove={handleMoveProject}
                onRenameChat={handleRenameChat}
                onMoveChat={handleMoveChat}
                onDeleteChat={handleDeleteProjectChat}
                onCreateChat={handleCreateProjectChat}
                moveTargets={flattenedProjects}
                chatLimit={groupLimit}
                forceOpen={searching}
              />
            </div>
          </SidebarGroupContent>
        )}
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="sidebar-section-label">
            <button
              type="button"
              className="sidebar-collapse-btn text-sm font-medium inline-flex items-center gap-1"
              onClick={() => setHistoryOpen((prev) => !prev)}
            >
              <ChevronDown
                className={`h-4 w-4 transition-transform ${historyOpen ? '' : '-rotate-90'}`}
                aria-hidden="true"
              />
              <span>{t('history', { ns: 'sidebar' })}</span>
            </button>
          </SidebarGroupLabel>
          {historyOpen && (
            <SidebarGroupContent>
              <SidebarMenu>
                {filteredHistory.length === 0 ? (
                  <SidebarMenuItem>
                    <div className="sidebar-history-empty">{t('noResults', { ns: 'sidebar' })}</div>
                  </SidebarMenuItem>
                ) : (
                  filteredHistory.map((entry) => {
                    const isActive = location.pathname === `/chat/${entry.id}`
                    return (
                      <SidebarMenuItem
                        key={entry.id}
                        className={cn("sidebar-history-item", activeRunByChatId[entry.id] && "sidebar-has-active-run")}
                      >
                        <SidebarMenuButton
                          asChild
                          tooltip={isMobile ? undefined : entry.preview}
                          isActive={isActive}
                          className="sidebar-history-button"
                        >
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() => handleChatSelect(entry.id)}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault()
                                handleChatSelect(entry.id)
                              }
                            }}
                            className="sidebar-history-button-inner"
                          >
                            <span className="sidebar-history-preview">{entry.preview}</span>
                          </div>
                        </SidebarMenuButton>
                        {activeRunByChatId[entry.id] ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <SidebarMenuAction
                                aria-label={t('stopRun', { ns: 'sidebar' })}
                                onClick={() => void handleStopChatRun(entry.id)}
                                className="sidebar-menu-action-ghost sidebar-run-stop h-5 w-5 rounded-lg border border-white/10 text-muted-foreground transition-colors hover:bg-destructive/20 hover:text-destructive"
                              >
                                <Square className="mx-auto h-3 w-3" aria-hidden="true" />
                              </SidebarMenuAction>
                            </TooltipTrigger>
                            <TooltipContent side="right">{t('stopRun', { ns: 'sidebar' })}</TooltipContent>
                          </Tooltip>
                        ) : null}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <SidebarMenuAction showOnHover aria-label="Chat-Aktionen" className="sidebar-menu-action-ghost">
                              <MoreHorizontal className="sidebar-history-delete-icon" aria-hidden="true" />
                            </SidebarMenuAction>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align={isMobile ? "end" : "start"}
                            side="top"
                            className="w-44 sidebar-dropdown"
                          >
                            <DropdownMenuItem
                              onClick={() => handleRenameChat(entry.preview, entry.id)}
                            >
                              {t('rename', { ns: 'common' })}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleMoveChat(entry.id, null)}>
                              {t('moveToHistory', { ns: 'sidebar' })}
                            </DropdownMenuItem>
                            {flattenedProjects.map((proj) => (
                              <DropdownMenuItem key={proj.id} onClick={() => handleMoveChat(entry.id, proj.id)}>
                                {proj.name}
                              </DropdownMenuItem>
                            ))}
                            <DropdownMenuSeparator />
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <DropdownMenuItem
                                  className="text-red-600 focus:text-red-600"
                                  onClick={(event) => handleDeleteChat(event as any, entry.id)}
                                >
                                  <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                                  <span>{t('delete', { ns: 'common' })}</span>
                                </DropdownMenuItem>
                              </TooltipTrigger>
                              <TooltipContent side="right">{t('deleteChat', { ns: 'sidebar' })}</TooltipContent>
                            </Tooltip>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </SidebarMenuItem>
                    )
                  })
                )}
              </SidebarMenu>
            </SidebarGroupContent>
          )}
        </SidebarGroup>
        </>
        )}
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton 
                  size="lg"
                  className={cn(isCollapsed && "justify-center")}
                >
                       <Avatar className={cn("h-8 w-8 rounded-lg")}>
                      <AvatarImage
                        src={user && typeof user === "object" ? user.avatar?.dataUrl ?? undefined : undefined}
                        alt={displayName}
                      />
                      <AvatarFallback>{userInitials}</AvatarFallback>
                    </Avatar>                   
                      {!isCollapsed && (
                        <div className="flex flex-col items-start leading-tight">
                          <span className="truncate font-medium">{displayName}</span>
                          {userEmail && (
                            <span className="text-[0.8rem] text-muted-foreground truncate max-w-[10rem]">
                              {userEmail}
                            </span>
                          )}
                        </div>
                      )}                   
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align={isMobile ? "end" : "start"}
                side="top"
                sideOffset={8}
                className="w-52 sidebar-dropdown sidebar-user-dropdown"
              >
                {user?.role === "admin" && (
                  <DropdownMenuItem onClick={() => navigate("/admin")}>
                    <Settings className="mr-2 h-4 w-4" aria-hidden="true" />
                    <span>{t('administration', { ns: 'sidebar' })}</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => navigate("/user-settings")}>
                  <User className="mr-2 h-4 w-4" aria-hidden="true" />
                  <span>{t('settings', { ns: 'sidebar' })}</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/automation")}>
                  <CalendarClock className="mr-2 h-4 w-4" aria-hidden="true" />
                  <span>{t('automation', { ns: 'sidebar' })}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {/* The documentation was reachable from the README and the
                    website but from nowhere inside the running application.
                    It follows the interface language: the site serves /de and
                    /en, and a German user landing on the English pages has to
                    find their way back by hand. noopener because this leaves
                    the installation. */}
                <DropdownMenuItem
                  onClick={() =>
                    window.open(
                      `https://docs.ontheia.ai/${i18n.language?.startsWith('de') ? 'de' : 'en'}/`,
                      '_blank',
                      'noopener,noreferrer'
                    )
                  }
                >
                  <BookOpen className="mr-2 h-4 w-4" aria-hidden="true" />
                  <span>{t('documentation', { ns: 'sidebar' })}</span>
                  <ExternalLink className="ml-auto h-3 w-3 opacity-50" aria-hidden="true" />
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-red-600 focus:text-red-600"
                  onClick={handleLogout}
                >
                  <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
                  <span>{t('logout', { ns: 'sidebar' })}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
        <div className="sidebar-footer-row">
        </div>
      </SidebarFooter>

      <SidebarRail />

      <AlertDialog open={Boolean(deleteProjectState)} onOpenChange={(open) => !open && setDeleteProjectState(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('deleteProject', { ns: 'sidebar' })}</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteProjectState?.deleteChats
                ? t('deleteProjectConfirm', { ns: 'sidebar', name: deleteProjectState?.name })
                : t('deleteProjectMoveChatsConfirm', { ns: 'sidebar', name: deleteProjectState?.name })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="ghost" onClick={() => setDeleteProjectState(null)}>{t('cancel', { ns: 'common' })}</AlertDialogCancel>
            <AlertDialogAction
              className="danger-button"
              onClick={async () => {
                if (!deleteProjectState) return
                try {
                  await deleteProject(deleteProjectState.id, { deleteChats: deleteProjectState.deleteChats })
                  const updated = await listProjects()
                  setProjects(updated)
                  await refreshChats()
                } catch (error) {
                  console.error(t('deleteProjectError', { ns: 'sidebar' }), error)
                } finally {
                  setDeleteProjectState(null)
                }
              }}
            >
              {t('delete', { ns: 'common' })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={createProjectOpen} onOpenChange={(open) => { setCreateProjectOpen(open); if (!open) setCreateProjectName(""); }}>
        <AlertDialogContent onOpenAutoFocus={focusInputOnOpen(createProjectInputRef)}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('createProject', { ns: 'sidebar' })}</AlertDialogTitle>
            <AlertDialogDescription>
              <div className="flex flex-col gap-2">
                <label className="text-sm text-muted-foreground" htmlFor="create-project-input">
                  {t('projectName', { ns: 'sidebar' })}
                </label>
                <Input
                  id="create-project-input"
                  type="text"
                  className="w-full"
                  ref={createProjectInputRef}
                  value={createProjectName}
                  onChange={(e) => setCreateProjectName(e.target.value)}
                  onKeyDown={submitOnEnter(submitCreateProject)}
                />
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="ghost" onClick={() => setCreateProjectOpen(false)}>{t('cancel', { ns: 'common' })}</AlertDialogCancel>
            <AlertDialogAction
              className="btn-default border-none"
              onClick={() => void submitCreateProject()}
            >
              {t('add', { ns: 'common' })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={Boolean(renameProjectState)} onOpenChange={(open) => !open && setRenameProjectState(null)}>
        <AlertDialogContent onOpenAutoFocus={focusInputOnOpen(renameProjectInputRef)}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('renameProject', { ns: 'sidebar' })}</AlertDialogTitle>
            <AlertDialogDescription>
              <div className="flex flex-col gap-2">
                <label className="text-sm text-muted-foreground" htmlFor="rename-project-input">
                  {t('newProjectName', { ns: 'sidebar' })}
                </label>
                <Input
                  id="rename-project-input"
                  type="text"
                  className="w-full"
                  ref={renameProjectInputRef}
                  value={renameProjectName}
                  onChange={(e) => setRenameProjectName(e.target.value)}
                  onKeyDown={submitOnEnter(submitRenameProject)}
                />
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="ghost" onClick={() => setRenameProjectState(null)}>{t('cancel', { ns: 'common' })}</AlertDialogCancel>
            <AlertDialogAction
              className="btn-default border-none"
              onClick={() => void submitRenameProject()}
            >
              {t('save', { ns: 'common' })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={Boolean(renameChatState)} onOpenChange={(open) => !open && setRenameChatState(null)}>
        <AlertDialogContent onOpenAutoFocus={focusInputOnOpen(renameChatInputRef)}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('renameChat', { ns: 'sidebar' })}</AlertDialogTitle>
            <AlertDialogDescription>
              <div className="flex flex-col gap-2">
                <label className="text-sm text-muted-foreground" htmlFor="rename-chat-input">
                  {t('newChatName', { ns: 'sidebar' })}
                </label>
                <Input
                  id="rename-chat-input"
                  type="text"
                  className="w-full"
                  ref={renameChatInputRef}
                  value={renameChatName}
                  onChange={(e) => setRenameChatName(e.target.value)}
                  onKeyDown={submitOnEnter(submitRenameChat)}
                />
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="ghost" onClick={() => setRenameChatState(null)}>{t('cancel', { ns: 'common' })}</AlertDialogCancel>
            <AlertDialogAction
              className="btn-default border-none"
              onClick={() => void submitRenameChat()}
            >
              {t('save', { ns: 'common' })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Sidebar>
  )
}
