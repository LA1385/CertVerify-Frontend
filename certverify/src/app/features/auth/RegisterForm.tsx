"use client";


import { useState } from "react";
import Button from "@/app/components/ui/Button";
import Input from "@/app/components/ui/Input";
import Link from "next/link"

export default function RegisterForm(){

    const [organisationName, setOrganisationName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isDisabled, setIsDisabled] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setIsDisabled(true);
        setTimeout(() => {
            console.log("Submitted successfuly")
            setIsDisabled(false);
        }, 2000)
    }

    return (
        <div className="space-y-7">
            <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                    <h1 className="font-display text-2xl font-bold text-primary">Create your account</h1>
                    <p className="text-sm text-on-surface-variant">Join the secure network for credential verification.</p>
                </div>
                <Input
                type="text"
                value={organisationName}
                onChange={(e) => setOrganisationName(e.target.value)}
                placeholder="University or Company Name"
                label="ORGANIZATION"
                />
                <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="akanni1850@gmail.com"
                label="Email ADDRESS"
                />
                <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                label="PASSWORD"/>
                <Button 
                type="submit"
                label="CREATE AN ACCOUNT"
                isDisabled= {isDisabled}
                />
            </form>
            <div className="flex items-center justify-center gap-2 border-t border-outline-variant pt-6 text-sm text-on-surface-variant">
                <p>Already have an account?</p>
                <Link href="/login" className="font-bold text-primary hover:text-secondary">
                    Log in
                </Link>
            </div>
        </div>
    )
}