'use client'

import { Provider } from "react-redux"
import { store } from "./index"
import React from "react";
import disableDevtool from "disable-devtool";

function blockViewSourceKeys(event: KeyboardEvent) {
    const key = event.key.toLowerCase()
    const devtoolsChord =
        event.key === 'F12' ||
        ((event.ctrlKey || event.metaKey) && event.shiftKey && (key === 'i' || key === 'j' || key === 'c')) ||
        (event.metaKey && event.altKey && (key === 'i' || key === 'j' || key === 'c' || key === 'u')) ||
        ((event.ctrlKey || event.metaKey) && key === 'u')
    if (!devtoolsChord) return
    event.preventDefault()
    event.stopPropagation()
}

function blockContextMenu(event: Event) {
    event.preventDefault()
}

export default function ReduxProvider({ children }: { children: React.ReactNode }) {
    React.useEffect(() => {
        if (process.env.NODE_ENV !== 'production') return

        window.addEventListener('keydown', blockViewSourceKeys, true)
        document.addEventListener('contextmenu', blockContextMenu, true)
        disableDevtool({
            url: 'about:blank',
            timeOutUrl: 'about:blank',
            disableMenu: true,
            disableSelect: false,
            disableCopy: false,
            disableCut: false,
            disablePaste: false,
            clearLog: true,
        })

        return () => {
            window.removeEventListener('keydown', blockViewSourceKeys, true)
            document.removeEventListener('contextmenu', blockContextMenu, true)
        }
    }, [])

    return <Provider store={store}>{children}</Provider>
}