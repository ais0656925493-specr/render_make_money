'use client'

import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'

import { modalShellClass, modalShellPadClass, modalTitleClass } from '#components/modals/modalStyles'
import { useAppStrings } from '@/hooks/useAppStrings'

interface ModalProps {
  isOpen?: boolean
  title?: string
  children?: React.ReactNode
  onClose?: () => void
  isClosable?: boolean | false
  heightFull?: boolean | false
  wide?: boolean
  /** Form hồ sơ dài: chữ và khoảng cách nhỏ hơn để khỏi cuộn */
  dense?: boolean
  /** Modal auth (mật khẩu / 2FA) hẹp hơn form hồ sơ */
  compact?: boolean
}

const Modal: React.FC<ModalProps> = ({
  isOpen,
  title,
  children,
  heightFull,
  wide = false,
  compact = false,
  dense = false,
  isClosable = false,
  onClose,
}) => {
  const t = useAppStrings()
  const widthClass = wide ? 'max-w-xl' : compact ? 'max-w-md' : 'max-w-lg'

  return (
    <AnimatePresence>
      {isOpen && (
          <motion.div
            key="modal-backdrop"
            className={`modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/45 ${
              dense
                ? 'p-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-0 sm:py-10'
                : 'pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:py-10'
            }`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            key="modal-content"
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? 'fbcm-modal-form-title' : undefined}
            className={`${dense ? 'mx-auto flex w-full min-w-0 max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-1rem)] flex-col overflow-hidden rounded-xl border border-[#dadde1] bg-white shadow-[0_8px_30px_rgba(15,20,30,0.14)] sm:max-h-[min(92dvh,calc(100dvh-5rem))] sm:rounded-2xl' : modalShellClass} ${dense ? 'px-3 py-2.5 sm:px-5 sm:py-3.5' : modalShellPadClass} ${widthClass} ${
              heightFull ? 'h-full max-h-none' : ''
            }`}
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.16 }}
          >
            {title ? (
              <div
                className={`relative flex items-center ${
                  dense ? 'mb-2 min-h-8 border-b border-[#eef0f3] pb-2' : 'mb-4 min-h-8 border-b border-[#eef0f3] pb-3'
                }`}
              >
                <h2
                  id="fbcm-modal-form-title"
                  className={
                    isClosable
                      ? 'w-full px-9 text-center text-[15px] font-bold leading-8 tracking-tight text-[#1c1e21] sm:text-[16px]'
                      : dense
                        ? `${modalTitleClass} !text-[15px]`
                        : modalTitleClass
                  }
                >
                  {title}
                </h2>
                {isClosable && onClose ? (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label={t.common.close}
                    className="absolute right-0 top-0 flex h-8 w-8 items-center justify-center rounded-full text-[#65676B] transition hover:bg-[#f0f2f5] hover:text-[#1c1e21] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
                      <path d="M3.2 3.2 L12.8 12.8 M12.8 3.2 L3.2 12.8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
                  </button>
                ) : null}
              </div>
            ) : null}

            <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default Modal
