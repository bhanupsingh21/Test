"use client"

import { Suspense, useEffect, useMemo, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { toast } from "react-toastify"
import { AppShell } from "@/components/app-shell"
import { apiGet } from "@/lib/api/client"
import {
  deleteAdminUser,
  getAdminRoles,
  getAdminUsers,
  updateAdminUserAccess,
} from "@/lib/api/endpoints"
import type {
  AdminRoleDto,
  AdminUserAccessUpdateDto,
  AdminUserDto,
} from "@/lib/api/contracts"
import type { AccessModule } from "@/lib/access-modules"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { CheckCircle2, Clock3, KeyRound, Shield, Trash2, UserCheck, Users, XCircle } from "lucide-react"

const ACCESS_ROLE_OPTIONS = [
  { kind: "module" as const, module: "raydar.home" as AccessModule, label: "Raydar Home Access" },
  { kind: "module" as const, module: "raydar.library" as AccessModule, label: "Raydar Library Access" },
  { kind: "module" as const, module: "raydar.trends" as AccessModule, label: "Raydar Trends Access" },
  { kind: "module" as const, module: "raydar.tv" as AccessModule, label: "Raydar TV Access" },
  { kind: "module" as const, module: "raydar.admin" as AccessModule, label: "Raydar Admin Access" },
] as const

type UserAccessDraft = {
  accessStatus: "pending" | "approved" | "rejected"
  allowedModules: AccessModule[]
  roleIds: number[]
}

function formatRoleLabel(role: AdminRoleDto) {
  return role.display_name?.trim() || role.role_name
}

function isRaydarRole(role: Pick<AdminRoleDto, "module_id">) {
  return role.module_id === "raydar"
}

function isRaydarAccessRole(role: Pick<AdminRoleDto, "module_id" | "role_name">) {
  return isRaydarRole(role) && role.role_name.endsWith(".access")
}

function getAccessModuleLabels(user: AdminUserDto) {
  const labels = ACCESS_ROLE_OPTIONS.flatMap((accessOption) =>
    user.allowed_modules.includes(accessOption.module) ? [accessOption.label] : [],
  )

  return Array.from(new Set(labels))
}

function AdminPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isAllowed, setIsAllowed] = useState(false)
  const [isChecking, setIsChecking] = useState(true)
  const [users, setUsers] = useState<AdminUserDto[]>([])
  const [roles, setRoles] = useState<AdminRoleDto[]>([])
  const [isLoadingData, setIsLoadingData] = useState(false)
  const [dataError, setDataError] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<number, UserAccessDraft>>({})
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null)
  const [modalDraft, setModalDraft] = useState<UserAccessDraft | null>(null)
  const [savingUserId, setSavingUserId] = useState<number | null>(null)
  const [deletingUserId, setDeletingUserId] = useState<number | null>(null)
  const [deleteTargetUserId, setDeleteTargetUserId] = useState<number | null>(null)
  const userRowRefs = useRef<Record<number, HTMLTableRowElement | null>>({})
  const dismissedRequestedUserIdRef = useRef<number | null>(null)

  const requestedUserId = useMemo(() => {
    const rawUserId = searchParams.get("openUserId")
    if (!rawUserId) return null
    const parsedUserId = Number(rawUserId)
    return Number.isInteger(parsedUserId) ? parsedUserId : null
  }, [searchParams])

  useEffect(() => {
    let mounted = true

    async function checkAccess() {
      try {
        const response = await apiGet<{ permissions?: string[] }>("/auth/me")
        if (!mounted) return

        const canAccessAdmin = (response.data?.permissions ?? []).some((permission) =>
          ["platform.admin", "platform.read.user", "platform.write.role"].includes(permission),
        )

        if (canAccessAdmin) {
          setIsAllowed(true)
        } else {
          router.replace("/raydar")
        }
      } catch {
        if (!mounted) return
        router.replace("/raydar")
      } finally {
        if (mounted) setIsChecking(false)
      }
    }

    void checkAccess()
    return () => {
      mounted = false
    }
  }, [router])

  useEffect(() => {
    if (!isAllowed) return

    let mounted = true

    async function loadAdminData() {
      setIsLoadingData(true)
      setDataError(null)

      try {
        const [usersData, rolesData] = await Promise.all([
          getAdminUsers(),
          getAdminRoles(),
        ])
        if (!mounted) return

        setUsers(usersData)
        setRoles(rolesData)
        setDrafts(
          Object.fromEntries(
            usersData.map((user) => [
              user.id,
              {
                accessStatus: user.access_status,
                allowedModules: user.allowed_modules,
                roleIds: user.roles.map((role) => role.id).filter((id) => id > 0),
              },
            ]),
          ),
        )
      } catch {
        if (!mounted) return
        setDataError("Failed to load admin data")
      } finally {
        if (mounted) setIsLoadingData(false)
      }
    }

    void loadAdminData()
    return () => {
      mounted = false
    }
  }, [isAllowed])

  const adminCount = useMemo(
    () => users.filter((user) => user.permission_keys.includes("platform.admin")).length,
    [users],
  )

  const activeSessionCount = useMemo(
    () => users.filter((user) => user.access_status === "approved").length,
    [users],
  )

  const roleAssignmentCount = useMemo(
    () => users.reduce((count, user) => count + user.roles.length, 0),
    [users],
  )

  useEffect(() => {
    if (selectedUserId === null) {
      setModalDraft(null)
      return
    }

    const selected = drafts[selectedUserId]
    setModalDraft(
      selected
        ? {
          accessStatus: selected.accessStatus,
          allowedModules: [...selected.allowedModules],
          roleIds: [...selected.roleIds],
        }
        : null,
    )
  }, [drafts, selectedUserId])

  useEffect(() => {
    if (!isAllowed || requestedUserId === null || users.length === 0) return
    if (dismissedRequestedUserIdRef.current === requestedUserId) return

    const targetUserExists = users.some((user) => user.id === requestedUserId)
    if (!targetUserExists) return

    setSelectedUserId(requestedUserId)

    const frameId = window.requestAnimationFrame(() => {
      userRowRefs.current[requestedUserId]?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      })
    })

    return () => window.cancelAnimationFrame(frameId)
  }, [isAllowed, requestedUserId, users])

  const closeManageAccessModal = () => {
    dismissedRequestedUserIdRef.current = requestedUserId
    setSelectedUserId(null)
    setModalDraft(null)

    if (requestedUserId !== null) {
      router.replace("/admin", { scroll: false })
    }
  }

  useEffect(() => {
    if (requestedUserId !== dismissedRequestedUserIdRef.current) return
    dismissedRequestedUserIdRef.current = null
  }, [requestedUserId])

  const updateModalDraft = (updater: (current: UserAccessDraft) => UserAccessDraft) => {
    setModalDraft((current) => (current ? updater(current) : current))
  }

  const saveUserAccess = async (userId: number) => {
    const draft = modalDraft
    if (!draft) return

    setSavingUserId(userId)
    setDataError(null)

    try {
      const updated = await updateAdminUserAccess(userId, draft satisfies AdminUserAccessUpdateDto)
      toast.success("User updated successfully.", { toastId: `admin-user-update-${userId}` })
      setUsers((current) => current.map((user) => (user.id === userId ? updated : user)))
      setDrafts((current) => ({
        ...current,
        [userId]: {
          accessStatus: updated.access_status,
          allowedModules: updated.allowed_modules,
          roleIds: updated.roles.map((role) => role.id).filter((id) => id > 0),
        },
      }))
      closeManageAccessModal()
    } catch {
      setDataError("Failed to save user RBAC")
    } finally {
      setSavingUserId(null)
    }
  }

  const confirmDeleteUser = async () => {
    const userId = deleteTargetUserId
    if (userId === null) return

    setDeletingUserId(userId)
    setDataError(null)

    try {
      await deleteAdminUser(userId)
      toast.success("User deleted successfully.", { toastId: `admin-user-delete-${userId}` })
      setUsers((current) => current.filter((user) => user.id !== userId))
      setDrafts((current) => {
        const nextDrafts = { ...current }
        delete nextDrafts[userId]
        return nextDrafts
      })
      if (selectedUserId === userId) {
        setSelectedUserId(null)
        setModalDraft(null)
      }
      setDeleteTargetUserId(null)
    } catch {
      setDataError("Failed to delete user")
    } finally {
      setDeletingUserId(null)
    }
  }

  const selectedUser = users.find((user) => user.id === selectedUserId) ?? null
  const selectedDraft = modalDraft
  const deleteTargetUser = users.find((user) => user.id === deleteTargetUserId) ?? null

  if (isChecking || !isAllowed) {
    return (
      <AppShell title="Admin">
        <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">
          Checking access...
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell title="Admin">
      <div className="flex flex-1 flex-col gap-6 bg-[linear-gradient(180deg,rgba(249,247,241,0.9)_0%,rgba(255,255,255,1)_22%)] p-6">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Card className="border-slate-200/80 bg-white/90 shadow-[0_18px_50px_-28px_rgba(15,23,42,0.35)]">
            <CardHeader className="pb-2">
              <CardDescription>Directory Size</CardDescription>
              <CardTitle className="flex items-center gap-2 text-3xl">
                <Users className="h-5 w-5 text-slate-500" />
                {users.length}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Total users available in the admin directory.
            </CardContent>
          </Card>

          <Card className="border-emerald-200/80 bg-emerald-50/80 shadow-[0_18px_50px_-28px_rgba(22,163,74,0.28)]">
            <CardHeader className="pb-2">
              <CardDescription>Login Approved</CardDescription>
              <CardTitle className="flex items-center gap-2 text-3xl text-emerald-700">
                <UserCheck className="h-5 w-5" />
                {activeSessionCount}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-emerald-700/80">
              Users currently allowed to sign in.
            </CardContent>
          </Card>

          <Card className="border-amber-200/80 bg-amber-50/80 shadow-[0_18px_50px_-28px_rgba(245,158,11,0.28)]">
            <CardHeader className="pb-2">
              <CardDescription>Platform Admins</CardDescription>
              <CardTitle className="flex items-center gap-2 text-3xl text-amber-700">
                <Shield className="h-5 w-5" />
                {adminCount}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-amber-700/80">
              Users with `platform.admin` access.
            </CardContent>
          </Card>

          <Card className="border-sky-200/80 bg-sky-50/80 shadow-[0_18px_50px_-28px_rgba(14,165,233,0.28)]">
            <CardHeader className="pb-2">
              <CardDescription>Role Assignments</CardDescription>
              <CardTitle className="flex items-center gap-2 text-3xl text-sky-700">
                <KeyRound className="h-5 w-5" />
                {roleAssignmentCount}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-sky-700/80">
              Active `user_roles` mappings across the directory.
            </CardContent>
          </Card>
        </div>

        <Card className="overflow-hidden border-slate-200/80 bg-white/92 shadow-[0_24px_60px_-36px_rgba(15,23,42,0.35)]">
          <CardHeader className="border-b border-slate-100 bg-slate-50/70">
            <CardTitle className="text-xl">User Directory</CardTitle>
            <CardDescription>
              Review login approval and access modules for each account.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/70 hover:bg-slate-50/70">
                  <TableHead className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">S.No.</TableHead>
                  <TableHead className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">User</TableHead>
                  <TableHead className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Access Modules</TableHead>
                  <TableHead className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Login</TableHead>
                  <TableHead className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user, index) => {
                  const accessLabel =
                    user.access_status === "approved"
                      ? "Approved"
                      : user.access_status === "rejected"
                        ? "Rejected"
                        : "Pending"
                  const accessModuleLabels = getAccessModuleLabels(user)

                  return (
                    <TableRow
                      key={user.id}
                      ref={(node) => {
                        userRowRefs.current[user.id] = node
                      }}
                      className="cursor-pointer hover:bg-slate-50/70"
                      onClick={() => setSelectedUserId(user.id)}
                    >
                      <TableCell className="px-6 py-4 text-center font-medium text-slate-600">{index + 1}</TableCell>
                      <TableCell className="px-6 py-4">
                        <div className="text-center font-medium text-slate-900">{user.name?.trim() || "-"}</div>
                        <div className="text-center text-sm text-slate-600">{user.email}</div>
                      </TableCell>
                      <TableCell className="px-6 py-4">
                        <div className="mx-auto flex max-w-lg flex-wrap justify-center gap-2">
                          {accessModuleLabels.length > 0 ? accessModuleLabels.map((label) => (
                            <Badge
                              key={`${user.id}-${label}`}
                              variant="outline"
                              className="rounded-full border-amber-300 bg-amber-50/35 px-3 py-1 text-[12px] font-semibold text-amber-900"
                            >
                              <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-amber-500" />
                              {label}
                            </Badge>
                          )) : (
                            <span className="text-sm font-medium text-slate-500">No Raydar access modules</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="px-6 py-4">
                        <div className="flex justify-center">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span
                                className={
                                  accessLabel === "Approved"
                                    ? "inline-flex h-8 w-8 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700"
                                    : accessLabel === "Rejected"
                                      ? "inline-flex h-8 w-8 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-700"
                                      : "inline-flex h-8 w-8 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-700"
                                }
                              >
                                {accessLabel === "Approved" ? (
                                  <CheckCircle2 className="h-4 w-4" />
                                ) : accessLabel === "Rejected" ? (
                                  <XCircle className="h-4 w-4" />
                                ) : (
                                  <Clock3 className="h-4 w-4" />
                                )}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent side="top">{accessLabel}</TooltipContent>
                          </Tooltip>
                        </div>
                      </TableCell>
                      <TableCell className="px-6 py-4">
                        <div className="flex justify-center">
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="outline"
                            className="border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-700"
                            disabled={deletingUserId === user.id}
                            onClick={(event) => {
                              event.stopPropagation()
                              setDeleteTargetUserId(user.id)
                            }}
                            aria-label="Delete user"
                            title="Delete user"
                          >
                            {deletingUserId === user.id ? <Clock3 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Dialog
          open={selectedUserId !== null}
          onOpenChange={(open) => {
            if (!open) {
              closeManageAccessModal()
            }
          }}
        >
          <DialogContent className="max-h-[90vh] max-w-3xl overflow-hidden p-0">
            {selectedUser && selectedDraft ? (
              <>
                <DialogHeader className="shrink-0 border-b border-slate-100 px-6 pt-5 pb-0">
                  <DialogTitle>Manage User</DialogTitle>
                  <DialogDescription>
                    Configure login approval and access modules for {selectedUser.name?.trim() || selectedUser.email}.
                  </DialogDescription>
                </DialogHeader>

                <ScrollArea className="max-h-[calc(90vh-12rem)] px-6">
                  <div className="grid gap-4 pt-0 pb-0">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                      <div>
                        <div className="font-semibold text-slate-900">{selectedUser.name?.trim() || "-"}</div>
                        <div className="text-sm text-slate-600">{selectedUser.email}</div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-sm font-semibold text-slate-900">Login Approval</div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant={selectedDraft.accessStatus === "approved" ? "default" : "outline"}
                          onClick={() =>
                            updateModalDraft((current) => ({
                              ...current,
                              accessStatus: "approved",
                            }))
                          }
                        >
                          Allow Login
                        </Button>
                        <Button
                          type="button"
                          variant={selectedDraft.accessStatus === "rejected" ? "default" : "outline"}
                          className={selectedDraft.accessStatus === "rejected" ? "bg-rose-600 hover:bg-rose-700" : "border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-700"}
                          onClick={() =>
                            updateModalDraft((current) => ({
                              ...current,
                              accessStatus: "rejected",
                              allowedModules: [],
                            }))
                          }
                        >
                          Reject Login
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-sm font-semibold text-slate-900">Access Modules</div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {ACCESS_ROLE_OPTIONS.map((accessRole) => {
                          const checked = selectedDraft.allowedModules.includes(accessRole.module)
                          return (
                            <label
                              key={accessRole.module}
                              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700"
                            >
                              <Checkbox
                                checked={checked}
                                onCheckedChange={(value) => {
                                  updateModalDraft((current) => ({
                                    ...current,
                                    allowedModules: value === true
                                      ? Array.from(new Set([...current.allowedModules, accessRole.module]))
                                      : current.allowedModules.filter((item) => item !== accessRole.module),
                                  }))
                                }}
                              />
                              <span>{accessRole.label}</span>
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                </ScrollArea>

                <DialogFooter className="shrink-0 border-t border-slate-100 px-6 py-4">
                  <Button type="button" variant="outline" onClick={closeManageAccessModal}>
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={() => void saveUserAccess(selectedUser.id)}
                    disabled={savingUserId === selectedUser.id}
                  >
                    {savingUserId === selectedUser.id ? "Saving..." : "Save Changes"}
                  </Button>
                </DialogFooter>
              </>
            ) : null}
          </DialogContent>
        </Dialog>

        <Dialog
          open={deleteTargetUserId !== null}
          onOpenChange={(open) => {
            if (!open && deletingUserId === null) {
              setDeleteTargetUserId(null)
            }
          }}
        >
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Delete User</DialogTitle>
              <DialogDescription>
                {`Are you sure you want to delete ${deleteTargetUser?.name?.trim() || deleteTargetUser?.email || "this user"}? This action cannot be undone.`}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={deletingUserId !== null}
                onClick={() => setDeleteTargetUserId(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                className="bg-rose-600 text-white hover:bg-rose-700"
                disabled={deletingUserId !== null}
                onClick={() => void confirmDeleteUser()}
              >
                {deletingUserId !== null ? "Deleting..." : "Delete"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {isLoadingData && <div className="text-sm text-muted-foreground">Loading admin data...</div>}
        {dataError && <div className="text-sm text-red-600">{dataError}</div>}
        {!isLoadingData && !dataError && users.length === 0 && (
          <div className="text-sm text-muted-foreground">No users found</div>
        )}
      </div>
    </AppShell>
  )
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Admin">
          <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">
            Loading admin workspace...
          </div>
        </AppShell>
      }
    >
      <AdminPageContent />
    </Suspense>
  )
}
