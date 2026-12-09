import { Loader2 } from "lucide-react"

type buttonProps = {
    label: string,
    type: "submit" | "button" | "reset" 
    value?: string,
    onSelect?: () => void,
    isDisabled: boolean,
    error?: string
}

// Blocks interaction while the button shows its loading spinner.
export default function Button({label, type, value, onSelect, isDisabled, error}: buttonProps){
    return (
    <div className="space-y-2">
        <button
        type={type}
        value={value}
        onClick={onSelect}
        disabled={isDisabled}
        className="flex h-12 w-full items-center justify-center bg-secondary px-5 text-sm font-bold tracking-[0.08em] text-white transition-colors hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
        >
            { isDisabled? <Loader2 className="size-5 animate-spin" aria-label="Loading" /> : label}
        </button>

        {error? <p className="text-xs text-error" role="alert">{error}</p> : null}
    </div>
    )
}
