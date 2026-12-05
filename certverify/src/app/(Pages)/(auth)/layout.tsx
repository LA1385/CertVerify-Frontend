import Image from "next/image";
import Providers from "@/app/providers";

type authLayoutProps = {
    children: React.ReactNode,
    bottomLink: React.ReactNode
}

// Gives both auth forms access to the same query client.
export default function AuthLayout({children}: authLayoutProps){
    const date = new Date();

    return (
        <div className="flex min-h-screen flex-col bg-surface px-gutter py-8 text-on-surface sm:py-10">
            {/* Top of Card */}
            <div className="mb-8 flex flex-col items-center text-center sm:mb-9">
                <Image
                    src="/images/certverify_logo.png"
                    alt= "Application logo"
                    loading="eager"
                    width={200}
                    height={54}
                    className="h-auto w-44 object-contain"
                />
                <p className="mt-3 text-sm text-on-surface-variant font-bold">Institutional security for professional credentialing.</p>
            </div>

            {/* Auth Card */}
            <div className="mx-auto w-full max-w-lg border border-outline-variant bg-surface-container-lowest px-6 py-8 shadow-sm sm:px-10 sm:py-10">
                <Providers>{children}</Providers>
            </div>
            
            {/* Bottom of Card */}
            <div className="mt-auto pt-10 text-xs text-on-surface-variant">
                <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 border-t border-outline-variant pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex gap-6">
                        <p>Privacy Policy</p>
                        <p>Terms of Service</p>
                    </div>
                    <div className="uppercase tracking-[0.08em]">
                        &copy; {date.getFullYear()} CertVerify. Security through clarity.
                    </div>
                </div>
            </div>
        </div>
    )
}
