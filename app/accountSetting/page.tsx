'use client'

import { ChevronLeft, CloudUpload, Loader2Icon, Eye, EyeOff, Check, ChevronsUpDown, Loader2, X, ImagePlus, Sparkles } from 'lucide-react'
import React, { useState, useCallback, useEffect, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useAppSelector } from "@/store"
import { motion, AnimatePresence } from "framer-motion"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import logo from '../../public/images/logo/logoName.png'
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import { uriAuth } from '@/public/apiuri/uri'
import { useRouter } from 'next/navigation'
import { passwordChange } from '@/apis/userActions/accountPassword'
import {validateImageFile} from '@/lib/validateImageFile'
import { personalChange } from '@/apis/userActions/accountPersonal'
import { avatarJSON } from '@/public/avatarJSon/avatar'

const avatarFallback = 'https://i.ibb.co.com/20knMBVT/avatar.jpg'

export default function Page() {

  const user = useAppSelector((s) => s.user?.data)

  const router = useRouter();
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [topBarImage, setTopBarImage] = useState('')
  const [imageError, setImageError] = useState("")
  const [imgLoaded, setImgLoaded] = useState(false)
  const [isPersonalLoading, setIsPersonalLoading] = useState(false)
  const [isPasswordLoading, setIsPasswordLoading] = useState(false)
  const [loading, setLoading] = useState(false);
  
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // ── Avatar dialog state ──────────────────────────────────────────────────
  const [isAvatarOpen, setIsAvatarOpen] = useState(false)
  const [selectedAvatarId, setSelectedAvatarId] = useState<number | null>(null)
  const [selectedAvatar, setSelectedAvatar] = useState<string | null>(null)
  const [avatarData, setAvatarData] = useState(avatarJSON)
  // ────────────────────────────────────────────────────────────────────────

  const [show, setShow] = useState({ current: false, new: false, confirm: false })
  const [personalError, setPersonalError] = useState({ name: "", title: "", bio: "" })
  const [personalData, setPersonalData] = useState({ name: "", title: "", bio: "" });

  const title = [
    { value: "Software Engineer", label: "Software Engineer" },
    { value: "Technician", label: "Technician" },
    { value: "Student", label: "Student" },
    { value: "Founder", label: "Founder" },
    { value: "Founder & CEO", label: "Founder & CEO" },
    { value: "Marketing HR", label: "Marketing HR" },
    { value: "Teacher", label: "Teacher" },
  ]

  useEffect(() => {
    if (user) {
      setPreview(user.profile_image ?? avatarFallback);
      setValue(user.title || '')
      setTopBarImage(user.profile_image || avatarFallback);
      setPersonalData({ name: user.name || "", title: user.title || "", bio: user.bio || "" })
    }
  }, [user]);

  const [passwordData, setPasswordData] = useState({
    currentPassword: "", newPassword: "", confirmPassword: ""
  });
  const [passwordError, setPasswordError] = useState("")

  const checks = {
    length: passwordData.newPassword.length >= 8,
    upper: /[A-Z]/.test(passwordData.newPassword),
    number: /[0-9]/.test(passwordData.newPassword),
    special: /[^A-Za-z0-9]/.test(passwordData.newPassword)
  };

  const isPasswordEmpty = !passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword;

  // ── Avatar handlers ──────────────────────────────────────────────────────
  const handleGenderAvatar = (gender: string) => {
    setSelectedAvatarId(null)
    setSelectedAvatar(null)
    setAvatarData(gender === 'all' ? avatarJSON : avatarJSON.filter(x => x.gender === gender))
  }

  const handleSelectAvatar = (id: number, link: string) => {
    setSelectedAvatarId(id)
    setSelectedAvatar(link)
    setImageError('')
  }

  const handleAvatarDialogAction = (confirm: boolean) => {
    if (confirm && selectedAvatar) {
      setSelectedFile(null)
      setPreview(selectedAvatar)
    } else {
      setSelectedAvatarId(null)
      setSelectedAvatar(null)
      setPreview(topBarImage)
    }
    setIsAvatarOpen(false)
  }
  // ────────────────────────────────────────────────────────────────────────

  const handlePersonalChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target
    setPersonalData(prev => ({ ...prev, [id]: value }))
    setPersonalError(prev => ({ ...prev, [id]: "" }))
  }, [])

  const handleTitleSelect = (newTitleValue: string) => {
    setPersonalData(prev => ({ ...prev, title: newTitleValue }));
    setPersonalError(prev => ({ ...prev, title: "" }));
  };

  const handlePasswordChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target
    setPasswordData(prev => ({ ...prev, [id]: value }))
  }, [])

  // ── Secure file handler with magic-byte validation ───────────────────────
  const processFile = async (file: File) => {
    const { valid, error } = await validateImageFile(file)
    if (!valid) {
      setImageError(error)
      return
    }
    setImageError("")
    setSelectedAvatar(null)
    setSelectedAvatarId(null)
    setSelectedFile(file)
    setPreview(URL.createObjectURL(file))
  }

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    await processFile(file)
    // reset so same file can be re-selected
    event.target.value = ""
  }

  // ── Drag & Drop ──────────────────────────────────────────────────────────
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }
  const handleDragLeave = () => setIsDragging(false)
  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) await processFile(file)
  }

  // ── Clear selection ──────────────────────────────────────────────────────
  const handleClearImage = () => {
    setSelectedFile(null)
    setSelectedAvatar(null)
    setSelectedAvatarId(null)
    setPreview(user?.profile_image || preview)
    setImageError("")
  }

  const currentPreviewSrc = selectedFile
    ? URL.createObjectURL(selectedFile)
    : (selectedAvatar || preview)

  const hasNewImage = selectedFile !== null || selectedAvatar !== null

  const isPersonalChanged =
    personalData.name !== (user?.name || "") ||
    personalData.title !== (user?.title || "") ||
    personalData.bio !== (user?.bio || "") ||
    hasNewImage

  const handlePersonalSubmit = async () => {
    const errors = { name: "", title: "", bio: "" }
    let hasError = false
    if (!personalData.name.trim()) { errors.name = "Name is required"; hasError = true }
    if (!personalData.title.trim()) { errors.title = "Title is required"; hasError = true }
    if (!personalData.bio.trim()) { errors.bio = "Bio is required"; hasError = true }
    setPersonalError(errors)
    if (hasError) return

    setIsPersonalLoading(true)
    try {
      const image: File | string | null = selectedFile ?? selectedAvatar ?? null

      const res = await personalChange({
        name: personalData.name,
        title: personalData.title,
        bio: personalData.bio,
        image,
      })

      if (!res.success) {
        toast("Warning!", { style: { color: "#f43f5e" }, description: res.message, richColors: true })
        return
      }

      toast("Success!", { style: { color: "#16a34a" }, description: res.message, richColors: true })
      setSelectedFile(null)
      setSelectedAvatar(null)
      setSelectedAvatarId(null)

    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong."
      toast("Error!", { style: { color: "#f43f5e" }, description: msg, richColors: true })
    } finally {
      setIsPersonalLoading(false)
    }
  }

  const handlePasswordSubmit = async () => {
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      setPasswordError("All password fields are required.")
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError("New password and confirm password do not match.")
      return;
    }
    if (!checks.length || !checks.upper || !checks.number || !checks.special) {
      setPasswordError("Password is too weak, please enter strong password!")
      return;
    }
    setPasswordError("");
    setIsPasswordLoading(true);
    try {
      const data = { currentPassword: passwordData.currentPassword, newPassword: passwordData.newPassword }
      const res = await passwordChange(data);
      if (res?.status === 429) {
        return toast("Warning!", { style: { color: "#f43f5e" }, description: res.message, richColors: true });
      }
      if (!res.success) {
        toast("Warning!", { style: { color: "#f43f5e" }, description: res.message, richColors: true });
        return;
      }
      toast("Success!", { style: { color: "#16a34a" }, description: res.message, richColors: true });
      router.push('/signin');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong. Try again."
      toast("Error!", { style: { color: "#f43f5e" }, description: msg, richColors: true });
    } finally {
      setIsPasswordLoading(false);
    }
  };

  const handleForgotClick = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const res = await fetch(`${uriAuth}/forgot-password/init`, { method: 'POST', credentials: 'include' });
      const responseData = await res.json();
      if (res?.status === 429) {
        setLoading(false);
        return toast("Warning!", { style: { color: "#f43f5e" }, description: responseData.message, richColors: true });
      }
      if (!res.ok) {
        toast('ERROR!', { style: { color: "#f43f5e" }, description: 'Something went wrong! Try again later…', richColors: true });
        setLoading(false);
        return;
      }
      router.push('/forgotPass');
    } catch {
      toast('SERVER OFFLINE', { style: { color: "#f43f5e" }, description: 'Cannot connect to server. Please try again later.', richColors: true });
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100">

      {/* Navbar */}
      <div className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 py-1 flex flex-wrap gap-3 justify-between items-center">
          <Link href="/chats">
            <Image alt="logo" src={logo} className="w-28 cursor-pointer" />
          </Link>
          <div className="flex items-center gap-3 flex-wrap justify-end">
            <Link
              href="/chats"
              className="flex items-center gap-2 text-sm text-blue-800 font-medium bg-blue-100 hover:bg-blue-200 px-3 py-2 rounded-md whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4" />
              Back to Chats
            </Link>
            <div className="w-12 h-12 relative shrink-0">
              {!imgLoaded && <Skeleton className="absolute inset-0 rounded-full bg-slate-200" />}
              {topBarImage && (
                <Image
                  src={topBarImage}
                  alt="profile"
                  fill
                  onLoad={() => setImgLoaded(true)}
                  className="rounded-full object-cover border"
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Cards Container */}
      <div className="max-w-6xl mx-auto px-4 mt-6 flex flex-col lg:flex-row items-center lg:items-stretch justify-center lg:justify-around gap-8 pb-8">

        {/* PERSONAL */}
        <div className="bg-white rounded-xl border w-full max-w-lg flex flex-col">

          <div className="flex items-center gap-3 px-6 py-3 border-b">
            <div className="w-[3px] h-5 bg-blue-800 rounded"></div>
            <h3 className="font-semibold text-lg">Personal Information</h3>
          </div>

          <div className="p-5 pt-3 flex flex-col flex-1">

            {/* ════════════════════════════════════════════════════════════
                REDESIGNED IMAGE SECTION
            ════════════════════════════════════════════════════════════ */}
            <div className="mt-2 mb-4 space-y-4">

              {/* ── Main preview + drop zone ── */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => !hasNewImage && fileInputRef.current?.click()}
                className={cn(
                  "relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-all duration-200 cursor-pointer overflow-hidden",
                  isDragging
                    ? "border-blue-500 bg-blue-50 scale-[1.01]"
                    : hasNewImage
                      ? "border-slate-200 bg-slate-50 cursor-default"
                      : "border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/40",
                  "py-2 px-4"
                )}
              >
                {/* Current / selected photo */}
                <div className="relative group mb-3">
                  <div className="w-21 h-21 rounded-full overflow-hidden ring-4 ring-white shadow-lg relative">
                    { preview?
                      <Image
                      src={currentPreviewSrc}
                      alt="profile preview"
                      fill
                      className="object-cover"
                      sizes="96px"
                    /> : <Skeleton className='w-21 h-21'/>
                    }
                  </div>

                  {/* Source badge */}
                  <AnimatePresence>
                    {hasNewImage && (
                      <motion.div
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        className={cn(
                          "absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center shadow-md border-2 border-white",
                          selectedAvatar ? "bg-violet-500" : "bg-green-500"
                        )}
                      >
                        <Check className="w-3 h-3 text-white" />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Label / drag hint */}
                {!hasNewImage ? (
                  <>
                    <div className="flex items-center gap-2 text-slate-400 mb-1">
                      <CloudUpload className="w-5 h-5" />
                      <span className="text-sm font-medium">
                        {isDragging ? "Drop to upload" : "Drag & drop or click to upload"}
                      </span>
                    </div>
                    <span className="text-xs text-slate-400">JPG, JPEG, PNG · max 5 MB</span>
                  </>
                ) : (
                  <div className="flex items-center gap-1.5 text-sm font-medium text-slate-600">
                    {selectedAvatar
                      ? <><Sparkles className="w-4 h-4 text-violet-500" /> Avatar selected</>
                      : <><Check className="w-4 h-4 text-green-500" /> Photo selected</>
                    }
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  accept="image/jpeg,image/jpg,image/png"
                  onChange={handleFileChange}
                />
              </div>

              {/* ── Error ── */}
              <AnimatePresence>
                {imageError && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="text-red-500 text-xs text-center"
                  >
                    {imageError}
                  </motion.p>
                )}
              </AnimatePresence>

              {/* ── Action row ── */}
              <div className="flex items-center gap-2">

                {/* Upload photo button */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 flex items-center justify-center gap-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:border-blue-400 hover:text-blue-700 hover:bg-blue-50 rounded-xl px-3 py-2.5 transition-all duration-150 shadow-xs"
                >
                  <ImagePlus className="w-4 h-4" />
                  Upload Photo
                </button>

                {/* Divider */}
                <span className="text-slate-300 text-sm font-medium select-none">or</span>

                {/* Choose avatar button → opens dialog */}
                <Dialog open={isAvatarOpen} onOpenChange={setIsAvatarOpen}>
                  <DialogTrigger asChild>
                    <button
                      type="button"
                      className="flex-1 flex items-center justify-center gap-2 text-sm font-medium text-violet-700 bg-violet-50 border border-violet-200 hover:border-violet-400 hover:bg-violet-100 rounded-xl px-3 py-2.5 transition-all duration-150 shadow-xs"
                    >
                      <Sparkles className="w-4 h-4" />
                      Pick Avatar
                    </button>
                  </DialogTrigger>

                  <DialogContent showCloseButton={false} className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle>Profile Avatar</DialogTitle>
                      <DialogDescription>
                        Choose an avatar that matches your gender and that you&apos;d like as your profile picture.
                      </DialogDescription>
                    </DialogHeader>

                    <div className="flex w-full max-w-sm flex-col gap-6">
                      <Tabs defaultValue="all" onValueChange={handleGenderAvatar}>
                        <TabsList className="gap-4">
                          <TabsTrigger value="all">All</TabsTrigger>
                          <TabsTrigger value="male">Male</TabsTrigger>
                          <TabsTrigger value="female">Female</TabsTrigger>
                        </TabsList>

                        {["all", "male", "female"].map((tab) => (
                          <TabsContent key={tab} value={tab}>
                            <div className="w-sm flex flex-wrap justify-center gap-2">
                              {avatarData.map((data, i) => (
                                <div
                                  key={data.id}
                                  onClick={() => handleSelectAvatar(i + 1, data.link)}
                                  className={cn(
                                    "relative w-[90px] h-[90px] cursor-pointer flex justify-center items-center border-4 rounded-full transition-all duration-150",
                                    selectedAvatarId === i + 1
                                      ? "border-blue-800 scale-105 shadow-md"
                                      : "border-white hover:border-slate-300"
                                  )}
                                >
                                  <Image
                                    alt="avatar"
                                    fill
                                    className="shadow-lg rounded-full object-cover"
                                    src={data.link}
                                    sizes="85px"
                                  />
                                  {selectedAvatarId === i + 1 && (
                                    <div className="absolute inset-0 rounded-full bg-blue-800/10 flex items-end justify-center pb-1">
                                      <Check className="w-4 h-4 text-blue-800 drop-shadow" />
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </TabsContent>
                        ))}
                      </Tabs>
                    </div>

                    <DialogFooter className="border-t pt-5 mt-2">
                      <Button variant="outline" onClick={() => handleAvatarDialogAction(false)}>
                        Cancel
                      </Button>
                      <Button
                        disabled={!selectedAvatarId}
                        onClick={() => handleAvatarDialogAction(true)}
                        className="bg-blue-800 cursor-pointer hover:bg-blue-700"
                      >
                        Done
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                {/* Clear button — only shown when something is selected */}
                <AnimatePresence>
                  {hasNewImage && (
                    <motion.button
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0, opacity: 0 }}
                      type="button"
                      onClick={handleClearImage}
                      title="Remove selection"
                      className="w-10 h-10 flex items-center justify-center rounded-xl border border-red-200 text-red-400 hover:text-red-600 hover:bg-red-50 hover:border-red-400 transition-all duration-150 shadow-sm shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
            </div>
            {/* ════════════ END IMAGE SECTION ════════════ */}

            {topBarImage ? (
              <div>
                <Label>Name</Label>
                <Input
                  id="name"
                  placeholder="Your full name"
                  value={personalData.name}
                  onChange={handlePersonalChange}
                  className="mb-1 mt-2"
                />
                {personalError.name && <p className="text-red-500 text-sm mb-2">{personalError.name}</p>}

                <Label className="mt-3">Title / Occupation</Label>
                <Popover open={open} onOpenChange={setOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={open}
                      className="w-full font-normal mt-2 justify-between"
                    >
                      {value
                        ? title.find((t) => t.value === value)?.label
                        : <span className="text-gray-400">Select your title / Occupation...</span>}
                      <ChevronsUpDown className="opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0">
                    <Command>
                      <CommandInput placeholder="Search title / Occupation...." className="h-9" />
                      <CommandList className="max-h-[300px] overflow-y-auto">
                        <CommandEmpty>No title / Occupation found.</CommandEmpty>
                        <CommandGroup>
                          {title.map((data) => (
                            <CommandItem
                              key={data.value}
                              value={data.value}
                              onSelect={(currentValue) => {
                                setValue(currentValue);
                                handleTitleSelect(currentValue);
                                setOpen(false);
                              }}
                            >
                              {data.label}
                              <Check className={cn("ml-auto", value === data.value ? "opacity-100" : "opacity-0")} />
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                {personalError.title && <p className="text-red-500 text-sm mt-1">{personalError.title}</p>}

                <Label className="mt-3">Bio</Label>
                <Textarea
                  id="bio"
                  placeholder="Write a short bio..."
                  value={personalData.bio}
                  onChange={handlePersonalChange}
                  className="mt-2"
                />
                {personalError.bio && <p className="text-red-500 text-sm mt-1 mb-2">{personalError.bio}</p>}

                <div className="mt-auto">
                  <Button
                    disabled={!isPersonalChanged || isPersonalLoading}
                    onClick={handlePersonalSubmit}
                    className="w-full mt-3 bg-blue-800 hover:bg-blue-900"
                  >
                    {isPersonalLoading ? (
                      <><Loader2Icon className="animate-spin mr-2" />Please wait...</>
                    ) : "Save Changes"}
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <Skeleton className="h-4 w-24 mb-2 rounded-sm" />
                <Skeleton className="h-9 w-full mb-4 rounded-sm" />
                <Skeleton className="h-4 w-20 mb-2 rounded-sm" />
                <Skeleton className="h-9 w-full mb-4" />
                <Skeleton className="h-4 w-16 mb-2 rounded-sm" />
                <Skeleton className="h-20 w-full mb-5" />
                <Skeleton className="h-9 w-full" />
              </>
            )}
          </div>
        </div>

        {/* PASSWORD — unchanged */}
        <div className="bg-white rounded-xl border w-full max-w-lg flex flex-col">

          <div className="flex items-center gap-3 px-6 py-3 border-b">
            <div className="w-[3px] h-5 bg-blue-800 rounded"></div>
            <h3 className="font-semibold text-lg">Password &amp; Security</h3>
          </div>

          <div className="p-5 pt-4 flex flex-col flex-1">

            <Label>Current Password</Label>
            <div className="relative mb-3 mt-1.5">
              <Input
                id="currentPassword"
                placeholder="Enter current password"
                type={show.current ? "text" : "password"}
                value={passwordData.currentPassword}
                onChange={handlePasswordChange}
              />
              <button
                type="button"
                onClick={() => setShow(prev => ({ ...prev, current: !prev.current }))}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-blue-800"
              >
                {show.current ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <Label>New Password</Label>
            <div className="relative mb-3 mt-1.5">
              <Input
                id="newPassword"
                placeholder="Enter new password"
                type={show.new ? "text" : "password"}
                value={passwordData.newPassword}
                onChange={handlePasswordChange}
              />
              <button
                type="button"
                onClick={() => setShow(prev => ({ ...prev, new: !prev.new }))}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-blue-800"
              >
                {show.new ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <motion.ul className="text-sm mb-5 ml-2 space-y-1">
              <li className={checks.length ? "text-green-600" : "text-slate-400"}>• 8+ characters</li>
              <li className={checks.upper ? "text-green-600" : "text-slate-400"}>• Uppercase letter</li>
              <li className={checks.number ? "text-green-600" : "text-slate-400"}>• Number</li>
              <li className={checks.special ? "text-green-600" : "text-slate-400"}>• Special character</li>
            </motion.ul>

            <Label>Confirm Password</Label>
            <div className="relative mb-3 mt-1.5">
              <Input
                id="confirmPassword"
                placeholder="Confirm new password"
                type={show.confirm ? "text" : "password"}
                value={passwordData.confirmPassword}
                onChange={handlePasswordChange}
              />
              <button
                type="button"
                onClick={() => setShow(prev => ({ ...prev, confirm: !prev.confirm }))}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-blue-800"
              >
                {show.confirm ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {passwordError && <p className="text-red-500 text-sm mb-4">{passwordError}</p>}

            <div className="flex justify-end">
              <span
                onClick={handleForgotClick}
                className={`text-sm underline-offset-4 flex items-center gap-2 ${loading ? 'opacity-50 cursor-not-allowed' : 'hover:underline cursor-pointer'}`}
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {loading ? 'Forgot your password...' : 'Forgot your password?'}
              </span>
            </div>

            <div className="mt-auto">
              <Button
                disabled={isPasswordEmpty || isPasswordLoading}
                onClick={handlePasswordSubmit}
                className="w-full mt-3 bg-blue-800 hover:bg-blue-900"
              >
                {isPasswordLoading ? (
                  <><Loader2Icon className="animate-spin mr-2" />Please wait...</>
                ) : "Update Password"}
              </Button>
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}