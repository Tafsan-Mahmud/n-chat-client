'use client'

import React, { useState, useRef } from 'react';
import { Check, ChevronsUpDown, CircleAlert, Loader2Icon, CloudUpload, ImagePlus, Sparkles, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { cn } from "@/lib/utils"
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import logo from '../../public/images/logo/logoName.png';
import Image from 'next/image';
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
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
} from "@/components/ui/tabs";

import { avatarJSON } from '@/public/avatarJSon/avatar';
import { updateUserProfile } from '@/apis/userActions/updateProfile';
import { validateImageFile } from '@/lib/validateImageFile';
import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '@/store';
import { setUser } from '@/store/slice/userSlice';

const img1 = 'https://i.ibb.co/NdHTBW2v/hero-4.jpg'
const img2 = 'https://i.ibb.co/KjNsdBwY/hero-3.jpg'
const img3 = 'https://i.ibb.co/vxFCjXvm/hero-2.jpg'

const titleOptions = [
    { value: "Software Engineer", label: "Software Engineer" },
    { value: "Technician", label: "Technician" },
    { value: "Student", label: "Student" },
    { value: "Founder", label: "Founder" },
    { value: "Founder & CEO", label: "Founder & CEO" },
    { value: "Marketing HR", label: "Marketing HR" },
    { value: "Teacher", label: "Teacher" },
]

export default function Page() {

    const router = useRouter();
    const user = useAppSelector((s) => s.user?.data);
    const dispatch = useAppDispatch();

    // ── Title combobox ───────────────────────────────────────────────────────
    const [open, setOpen] = useState(false);
    const [value, setValue] = useState("");

    // ── Form errors ──────────────────────────────────────────────────────────
    const [ttlError, setTtlError] = useState('');
    const [bioError, setBioError] = useState('');
    const [imageError, setImageError] = useState('');

    // ── Submission state ─────────────────────────────────────────────────────
    const [isSubmitting, setIsSubmitting] = useState(false);

    // ── Image / avatar state ─────────────────────────────────────────────────
    const [selectedAvatarId, setSelectedAvatarId] = useState<number | null>(null);
    const [selectedAvatar, setSelectedAvatar] = useState<string | null>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [isAvatarOpen, setIsAvatarOpen] = useState(false);
    const [avatarData, setAvatarData] = useState(avatarJSON);
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // ── Form data ────────────────────────────────────────────────────────────
    const [formData, setFormData] = useState({
        title: '',
        bio: '',
    });

    // ── Derived ──────────────────────────────────────────────────────────────
    const hasNewImage = selectedFile !== null || selectedAvatar !== null;

    // The single source of truth for what is currently "shown" in the preview
    const currentPreviewSrc: string | null = selectedFile
        ? URL.createObjectURL(selectedFile)
        : selectedAvatar ?? null;

    // ── Form handlers ────────────────────────────────────────────────────────
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setBioError('');
        const { id, value } = e.target;
        setFormData(prev => ({ ...prev, [id]: value }));
    };

    const handleTitleSelect = (newValue: string) => {
        setTtlError('');
        setValue(newValue);
        setFormData(prev => ({ ...prev, title: newValue }));
    };

    // ── Avatar handlers ──────────────────────────────────────────────────────
    const handleGenderAvatar = (gender: string) => {
        setSelectedAvatarId(null);
        setSelectedAvatar(null);
        setAvatarData(gender === 'all' ? avatarJSON : avatarJSON.filter(x => x.gender === gender));
    };

    const handleSelectAvatar = (id: number, link: string) => {
        setSelectedAvatarId(id);
        setSelectedAvatar(link);
        setImageError('');
    };

    const handleAvatarDialogAction = (confirm: boolean) => {
        if (confirm && selectedAvatar) {
            // Avatar chosen — clear any uploaded file so only avatar is active
            setSelectedFile(null);
        } else {
            // Cancelled — revert pending avatar pick
            setSelectedAvatarId(null);
            setSelectedAvatar(null);
        }
        setIsAvatarOpen(false);
    };

    // ── Secure file processing with magic-byte validation ────────────────────
    const processFile = async (file: File) => {
        const { valid, error } = await validateImageFile(file);
        if (!valid) {
            setImageError(error);
            return;
        }
        setImageError('');
        // Clear any previously chosen avatar
        setSelectedAvatar(null);
        setSelectedAvatarId(null);
        setSelectedFile(file);
    };

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        await processFile(file);
        // Reset so the same file can be re-selected
        event.target.value = '';
    };

    // ── Drag & Drop ──────────────────────────────────────────────────────────
    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };
    const handleDragLeave = () => setIsDragging(false);
    const handleDrop = async (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) await processFile(file);
    };

    // ── Clear selection ──────────────────────────────────────────────────────
    const handleClearImage = () => {
        setSelectedFile(null);
        setSelectedAvatar(null);
        setSelectedAvatarId(null);
        setImageError('');
    };

    // ── Submit ───────────────────────────────────────────────────────────────
    const handleUpdateInfo = async (e: React.FormEvent) => {
        e.preventDefault();

        const { title, bio } = formData;
        let hasError = false;

        // Validate title
        if (!title.trim()) {
            setTtlError('Please select Title / Occupation');
            hasError = true;
        } else {
            setTtlError('');
        }

        // Validate bio
        if (!bio.trim()) {
            setBioError('Please add some bio');
            hasError = true;
        } else {
            setBioError('');
        }

        // Validate image
        if (!selectedFile && !selectedAvatar) {
            setImageError('Please upload a photo or pick an avatar');
            hasError = true;
        } else {
            setImageError('');
        }

        if (hasError) return;

        setIsSubmitting(true);

        try {
            const data = new FormData();
            data.append('title', title.trim());
            data.append('bio', bio.trim());

            if (selectedFile) {
                data.append('image', selectedFile);
            } else if (selectedAvatar) {
                data.append('avatarUrl', selectedAvatar);
            }

            const response = await updateUserProfile(data);

            if (response.status === 'SUCCESS') {
                toast(response.status, {
                    description: response.message,
                    style: { color: '#22c55e' },
                    richColors: true,
                });
                dispatch(setUser(response.user));
                router.push('/chats');
            } else {
                toast('Warning!', {
                    description: response.message || 'Update failed. Please try again.',
                    style: { color: '#f43f5e' },
                    richColors: true,
                });
            }
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Something went wrong';
            toast('Error!', {
                description: msg,
                style: { color: '#ef4444' },
                richColors: true,
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className='w-full relative min-h-screen bg-[#ffffff] flex justify-center items-center p-5 max-md:p-20'>

            {/* Logo */}
            <div className='cursor-pointer fixed top-2 left-5 w-[150px] h-[80px]'>
                <Image alt='logo' src={logo} priority />
            </div>

            <div className='bg-[#ECEFF1] w-[90%] md:w-2/3 lg:w-1/2 xl:w-1/3 2xl:w-[30%] pb-10 rounded'>

                {/* Header */}
                <div className='relative bg-gradient-to-t from-[#fff] to-blue-300 rounded-tr-lg rounded-tl-lg'>
                    <div className='py-4 px-5 z-10'>
                        <h1 className='text-lg text-center max-md:text-md font-semibold text-gray-700 border-b border-gray-600 pb-4'>
                            Update Account
                        </h1>

                        {/* Hero images */}
                        <div className='my-3 flex justify-center'>
                            <div>
                                <div className='flex items-center justify-center'>
                                    <div className='relative flex items-center justify-center gap-8 w-full max-w-[200px] my-3'>
                                        <div className='absolute z-2 top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[70px] rounded-full h-[70px] flex justify-center items-center'>
                                            <Image
                                                alt='author image'
                                                fill
                                                className='rounded-full shadow-xl border-3 border-white object-cover'
                                                src={img1}
                                                sizes="70px"
                                            />
                                        </div>
                                        <div className='relative w-[65px] h-[65px] flex justify-center items-center'>
                                            <Image alt='author image' fill className='shadow-xl rounded-full border object-cover' src={img2} sizes="65px" />
                                        </div>
                                        <div className='relative w-[65px] h-[65px] flex justify-center items-center'>
                                            <Image alt='author image' fill className='shadow-xl rounded-full border object-cover' src={img3} sizes="65px" />
                                        </div>
                                    </div>
                                </div>
                                <div className='text-center'>
                                    <h3 className='text-2xl mb-1 font-bold text-gray-700'>Revamp Your Profile</h3>
                                    <p className='text-gray-700'>Update your profile to reflect the best version of yourself.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ════════════════════════════════════════════════════════════
                    IMAGE SECTION  (same system as AccountSettingPage)
                ════════════════════════════════════════════════════════════ */}
                <div className="px-5 mt-2 mb-2 space-y-3">

                    {/* Drop zone / preview */}
                    <div
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        onClick={() => !hasNewImage && fileInputRef.current?.click()}
                        className={cn(
                            "relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-all duration-200 overflow-hidden py-3 px-4",
                            isDragging
                                ? "border-blue-500 bg-blue-50 scale-[1.01] cursor-copy"
                                : hasNewImage
                                    ? "border-slate-200 bg-slate-50 cursor-default"
                                    : "border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/40 cursor-pointer"
                        )}
                    >
                        {/* Avatar / photo preview ring */}
                        <div className="relative mb-3">
                            <div className="w-21 h-21 rounded-full overflow-hidden ring-4 ring-white shadow-lg relative bg-slate-200">
                                {currentPreviewSrc && (
                                    <Image
                                        src={currentPreviewSrc}
                                        alt="profile preview"
                                        fill
                                        className="object-cover"
                                        sizes="96px"
                                    />
                                )}
                                {/* Placeholder icon when nothing selected */}
                                {!currentPreviewSrc && (
                                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                                        <ImagePlus className="w-8 h-8" />
                                    </div>
                                )}
                            </div>

                            {/* Selection badge */}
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

                        {/* Hint text */}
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

                    {/* Animated error */}
                    <AnimatePresence>
                        {imageError && (
                            <motion.p
                                initial={{ opacity: 0, y: -4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                className="text-red-500 text-xs text-center font-medium"
                            >
                                {imageError}
                            </motion.p>
                        )}
                    </AnimatePresence>

                    {/* Action row */}
                    <div className="flex items-center gap-2">

                        {/* Upload photo */}
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="flex-1 flex items-center justify-center gap-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:border-blue-400 hover:text-blue-700 hover:bg-blue-50 rounded-xl px-3 py-2.5 transition-all duration-150 shadow-xs"
                        >
                            <ImagePlus className="w-4 h-4" />
                            Upload Photo
                        </button>

                        <span className="text-slate-300 text-sm font-medium select-none">or</span>

                        {/* Pick avatar — opens dialog */}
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

                        {/* Clear — animated, only when something is selected */}
                        <AnimatePresence>
                            {hasNewImage && (
                                <motion.button
                                    initial={{ scale: 0, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0, opacity: 0 }}
                                    type="button"
                                    onClick={handleClearImage}
                                    title="Remove selection"
                                    className="w-10 h-10 flex items-center justify-center rounded-xl border border-red-200 text-red-400 hover:text-red-600 hover:bg-red-50 hover:border-red-400 transition-all duration-150 shadow-xs shrink-0"
                                >
                                    <X className="w-4 h-4" />
                                </motion.button>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
                {/* ════════════ END IMAGE SECTION ════════════ */}

                {/* ── Inputs ────────────────────────────────────────────────── */}
                <div className='flex flex-col justify-center items-center px-5 py-4'>
                    <div className='w-full'>
                        <div>
                            {/* Name — read-only */}
                            <Label htmlFor="name" className='text-slate-700'>
                                Name — <span className='text-gray-400 font-normal'>( not editable right now! )</span>
                            </Label>
                            <Input
                                className='text-slate-700 mb-4 mt-2 bg-slate-50'
                                type="text"
                                id="name"
                                placeholder="your name"
                                readOnly
                                value={user?.name ?? ""}
                            />

                            {/* Title / Occupation */}
                            <Label htmlFor="title" className='text-slate-700 flex items-center gap-1'>
                                Title / Occupation
                                {ttlError && (
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <CircleAlert className='text-red-500 w-4 cursor-default' />
                                        </TooltipTrigger>
                                        <TooltipContent><p>{ttlError}</p></TooltipContent>
                                    </Tooltip>
                                )}
                            </Label>
                            <Popover open={open} onOpenChange={setOpen}>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        role="combobox"
                                        aria-expanded={open}
                                        className={cn(
                                            "w-full text-slate-700 mb-4 mt-2 bg-slate-50 justify-between font-normal",
                                            ttlError && "border-red-500"
                                        )}
                                    >
                                        {value
                                            ? titleOptions.find(t => t.value === value)?.label
                                            : <span className='text-gray-400'>Select your title / Occupation...</span>}
                                        <ChevronsUpDown className="opacity-50" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0">
                                    <Command>
                                        <CommandInput placeholder="Search title / Occupation...." className="h-9" />
                                        <CommandList className="max-h-[300px] overflow-y-auto">
                                            <CommandEmpty>No title / Occupation found.</CommandEmpty>
                                            <CommandGroup>
                                                {titleOptions.map(data => (
                                                    <CommandItem
                                                        key={data.value}
                                                        value={data.value}
                                                        onSelect={(currentValue) => {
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

                            {/* Bio */}
                            <Label htmlFor="bio" className='flex items-center gap-1'>
                                Your Bio
                                {bioError && (
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <CircleAlert className='text-red-500 w-4 cursor-default' />
                                        </TooltipTrigger>
                                        <TooltipContent><p>{bioError}</p></TooltipContent>
                                    </Tooltip>
                                )}
                            </Label>
                            <Textarea
                                required
                                placeholder="Type your bio here."
                                className={cn(
                                    "text-slate-700 mb-4 mt-2 bg-slate-50",
                                    bioError && "border-red-500"
                                )}
                                id="bio"
                                value={formData.bio}
                                onChange={handleInputChange}
                            />
                        </div>

                        <Button
                            onClick={handleUpdateInfo}
                            disabled={isSubmitting}
                            type="submit"
                            className="cursor-pointer w-full bg-blue-800 hover:bg-blue-900"
                        >
                            {isSubmitting
                                ? <><Loader2Icon className="animate-spin mr-2" />Please wait...</>
                                : 'Update'
                            }
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}