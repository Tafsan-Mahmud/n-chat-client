'use client'
import Ppts from "@/components/ppts"
import logo from '@/public/images/logo/short-logo.png'
import { Button } from "@/components/ui/button"
import {
    Card,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    CardContent,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Link from "next/link"
import Image from "next/image"
import Multibg from "@/components/multibg"
import { useCallback, useState } from "react"
import { useRouter } from "next/navigation"
import { Eye, EyeOff, Loader2, Loader2Icon } from "lucide-react"
import { SigninAuth } from "@/apis/handleSignin"
import { toast } from "sonner"
import { uriAuth } from "@/public/apiuri/uri"
import ThemeToggle from "@/components/ThemeToggle"

export default function Login() {

    const router = useRouter();
    const [showPass, setShowPass] = useState(false);
    const [isClicked, setIsClicked] = useState(false);
    const [loading, setLoading] = useState(false);

    const [formData, setFormData] = useState({
        email: '',
        password: '',
    });
    const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const { id, value } = e.target;
        setFormData(prev => ({ ...prev, [id]: value }));
    }, []);



    const handleSubmit = useCallback(async (e: React.FormEvent) => {
        e.preventDefault();
        setIsClicked(true)
        const res = await SigninAuth(formData, router);

        if (res?.status === 429) {
            setIsClicked(false)
            return toast("Warning!", {
                style: {
                    color: "#f43f5e"
                },
                description: res.message,
                richColors: true,
            });
        }
        //
        if (res.status === 'SUCCESS') {
            toast(res.status, {
                style: {
                    color: "#22c55e"
                },
                description: res.message,
                richColors: true,
            });
            // setIsClicked(false)
        }
        if (res.status === "PROCESS!") {
            setIsClicked(false)
            toast(res.status, {
                style: {
                    color: "#c5a222ff"
                },
                description: res.message,
                richColors: true,
            });
        }
        if (res.status === 'ERROR!') {
            setIsClicked(false)
            toast(res.status, {
                style: {
                    color: "#f43f5e"
                },
                description: res.message,
                richColors: true,
            });
        }

    }, [formData, router]);

    // forgot Password route Allowness
    const handleForgotClick = async () => {
        if (loading) return; // prevent spam
        setLoading(true);
        try {
            const res = await fetch(`${uriAuth}/forgot-password/init`, {
                method: 'POST',
                credentials: 'include',
            });
            const responseData = await res.json();

            if (res?.status === 429) {
                setLoading(false);
                return toast("Warning!", {
                    style: {
                        color: "#f43f5e"
                    },
                    description: responseData.message,
                    richColors: true,
                });

            }
            if (!res.ok) {
                toast('ERROR!', {
                    style: { color: "#f43f5e" },
                    description: 'Something went wrong! Try again later…',
                    richColors: true,
                });

                setLoading(false);
                return;
            }
            router.push('/forgotPass');
        } catch (err) {
            toast('SERVER OFFLINE', {
                style: { color: "#f43f5e" },
                description: 'Cannot connect to server. Please try again later.',
                richColors: true,
            });
            setLoading(false);
        }
    };


    return (
        <div className="min-h-screen relative flex flex-col">
            <Multibg />
            <ThemeToggle />
            <div className="flex-grow flex flex-col items-center justify-center p-4">
                <Card className="w-full rounded-md bg-surface border border-border-base max-w-sm shadow-none relative pt-12">
                    <form onSubmit={handleSubmit}>
                        <div
                            className="absolute -top-10 left-1/2 -translate-x-1/2 w-17 h-17 rounded-full flex items-center justify-center overflow-hidden">
                            <div className='cursor-pointer w-[150px] h-[80px]'>
                                <Image
                                    alt='logo'
                                    src={logo}
                                />
                            </div>
                        </div>
                        {/* Card Header */}
                        <CardHeader>
                            <CardTitle className="text-2xl text-center text-text-base mb-2">Sign In</CardTitle>
                            <CardDescription className="text-center pb-5 text-text-subtle">
                               Enter your email and password to access your account and continue where you left off.
                            </CardDescription>
                        </CardHeader>
                        {/* Card Content (Form) */}
                        <CardContent>

                            <div className="flex flex-col gap-7">
                                <div className="grid gap-2">
                                    <Label className="text-text-base" htmlFor="email">Email</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        placeholder="Enter your email"
                                        required
                                        value={formData.email}
                                        onChange={handleInputChange}
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label className="text-text-base" htmlFor="password">Password</Label>
                                    <div className="relative">
                                        <Input
                                            id="password"
                                            placeholder="Enter password"
                                            type={showPass ? 'text' : 'password'}
                                            required
                                            value={formData.password}
                                            onChange={handleInputChange}
                                            className="pr-10"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPass(prev => !prev)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle hover:text-text-base transition-colors"
                                        >
                                            {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                        </button>
                                    </div>
                                </div>
                            </div>
                            <div className="flex justify-end mt-3">
                                <span
                                    onClick={handleForgotClick}
                                    className={`text-sm underline-offset-4 flex items-center gap-2 text-text-muted ${loading ? 'opacity-50 cursor-not-allowed' : 'hover:underline cursor-pointer'} `} >
                                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                                    {loading ? 'Forgot your password...' : 'Forgot your password?'}
                                </span>
                            </div>

                        </CardContent>
                        {/* Card Footer (Button) */}
                        <CardFooter className="flex-col gap-2 mt-3">
                            <Button type="submit" disabled={isClicked} className="w-full text-text-on-primary cursor-pointer my-3 bg-primary hover:bg-primary-hover">
                                {
                                    isClicked ? <><Loader2Icon className="animate-spin" />
                                        Please wait..</> : 'Sign In'
                                }
                            </Button>
                        </CardFooter>
                        {/* "New User?" Section */}
                        <div className="text-center my-3 text-sm">
                            <span><span className="text-text-muted">New User?</span> <Link className="text-text-base font-semibold" href={'/register'}>Create and account</Link></span>
                        </div>
                    </form>
                </Card>
                <Ppts />
            </div>
        </div>
    )
}