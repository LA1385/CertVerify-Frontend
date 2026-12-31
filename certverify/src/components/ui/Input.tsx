type inputProps = {
    label: string,
    value: string,
    placeholder: string,
    type: 'text'| 'password' | 'email',
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void,
    id?: string,
    error?: string
}

export default function Input({label, value, placeholder, type, onChange, id, error}: inputProps){
    return(
        <div className="space-y-2">
            <label htmlFor={id} className="block text-xs font-bold tracking-[0.08em] text-on-surface-variant">{label}</label>
            <input
                id={id}
                value={value}
                placeholder={placeholder}
                type={type}
                onChange={onChange}
                aria-invalid={Boolean(error)}
                aria-describedby={id && error ? `${id}-error` : undefined}
                className={`h-14 w-full border bg-surface-container-lowest px-4 text-base text-primary outline-none transition-colors placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/15 ${error ? "border-error focus:border-error focus:ring-error/15" : "border-outline-variant"}`}
            />
            {error? <p id={id ? `${id}-error` : undefined} className="text-xs text-error" role="alert">{error}</p>: null}
        </div>
    )
}
