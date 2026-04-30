'use client'

import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { useAppDispatch } from '@/store';
import { setTheme as setReduxTheme } from '@/store/slice/themeSlice';
import { Monitor, Moon, Sun } from 'lucide-react';

const options = [
    { value: 'light', label: 'Light', Icon: Sun },
    { value: 'system', label: 'System', Icon: Monitor },
    { value: 'dark', label: 'Dark', Icon: Moon },
] as const

type Theme = typeof options[number]['value']

export default function ThemeToggle() {
    const { theme, setTheme } = useTheme()
    const dispatch = useAppDispatch()
    const [mounted, setMounted] = useState(false)
    const [visualActive, setVisualActive] = useState<Theme>('system')

    useEffect(() => setMounted(true), [])

    useEffect(() => {
        if (theme) setVisualActive(theme as Theme)
    }, [theme])

    const handleSelect = (value: Theme) => {
        setTheme(value)
        dispatch(setReduxTheme(value))
    }

    if (!mounted) return (
        <div className="h-10 w-40 m-5 rounded-full bg-surface-hover animate-pulse" />
    )

    const activeIndex = options.findIndex(o => o.value === theme)

    return (
        <div
            role="radiogroup"
            aria-label="Theme"
            className="relative flex items-center w-40 m-5 p-1 bg-surface border border-border-base rounded-full shadow-sm"
        >
            <span
                aria-hidden
                className="absolute top-1 h-7 w-[48px] rounded-full bg-primary shadow-sm transition-transform duration-300 ease-in-out"
                style={{ transform: `translateX(${activeIndex * 49}px)` }}
            />

            {options.map(({ value, label, Icon }) => {
                const active = visualActive === value
                return (
                    <button
                        key={value}
                        role="radio"
                        aria-checked={active}
                        aria-label={label}
                        title={label}
                        onClick={() => handleSelect(value)}
                        className="relative z-10 flex items-center justify-center w-12 h-7 rounded-full cursor-pointer"
                        style={{ transition: 'none' }} // ← kills the global color transition
                    >
                        <Icon
                            className="w-3.5 h-3.5"
                            style={{
                                color: active ? '#ffffff' : 'var(--text-muted)',
                                transition: 'none',
                            }}
                        />
                    </button>
                )
            })}
        </div>
    )
}