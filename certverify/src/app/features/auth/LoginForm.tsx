"use client";


import { useState } from "react";
import Button from "@/app/components/ui/Button";
import Input from "@/app/components/ui/Input";
import Link from "next/dist/client/link";

export default function LoginForm(){

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isDisabled, setIsDisabled] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setIsDisabled(true);
        setTimeout(() => {
            console.log("Login successfuly")
            setIsDisabled(false);
        }, 2000)
    }

    return (
        <div className="space-y-8">
            <div className="space-y-2">
                <h1 className="font-display text-2xl font-bold text-primary">Login</h1>
                <p className="text-xs font-bold tracking-[0.08em] text-on-surface-variant">AUTHORIZED ACCESS ONLY</p>
            </div>
            <div>
                <form onSubmit={handleSubmit} className="space-y-5">
                <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="akanni1850@gmail.com"
                    label="EMAIL ADDRESS"
                />
                <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    label="PASSWORD"/>
                    <p className="-mt-2 text-sm font-semibold text-secondary">Forgot password?</p>
                    <Button 
                    type="submit"
                    label="LOG IN"
                    isDisabled= {isDisabled}
                />
                </form>
            </div>
            <div className="flex items-center justify-center gap-2 border-t border-outline-variant pt-6 text-sm text-on-surface-variant">
                <p>Don&apos;t have an account?</p>
                <Link href="/register" className="font-bold text-primary hover:text-secondary">
                    Sign up
                </Link>
            </div>
        </div>
    )
}