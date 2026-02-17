import { useRef, useState, useCallback, useEffect } from 'react'
import { EditorState } from './types'

interface PreviewProps {
  state: EditorState
  setState: React.Dispatch<React.SetStateAction<EditorState>>
}

// Detect if text contains RTL characters (Arabic, Pashto, Urdu, etc.)
const isRTL = (text: string): boolean => {
  // Remove HTML tags for detection
  const cleanText = text.replace(/<[^>]*>/g, '')
  // Check for Arabic/Pashto/Urdu characters (Arabic script range)
  const rtlPattern = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/
  return rtlPattern.test(cleanText)
}

export default function Preview({ state, setState }: PreviewProps) {
  const previewRef = useRef<HTMLDivElement>(null)
  const textElementRef = useRef<HTMLDivElement>(null)
  const footerElementRef = useRef<HTMLDivElement>(null)
  const [isDraggingText, setIsDraggingText] = useState(false)
  const [isDraggingFooter, setIsDraggingFooter] = useState(false)
  const [isDraggingDate, setIsDraggingDate] = useState(false)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const textDirection = isRTL(state.text) ? 'rtl' : 'ltr'

  const handleTextMouseDown = useCallback((e: React.MouseEvent) => {
    if (!state.image || !previewRef.current) return // Only allow dragging when there's an image
    e.preventDefault()
    const rect = previewRef.current.getBoundingClientRect()
    setIsDraggingText(true)
    // Store the offset from the mouse position to the element's current position
    setDragOffset({
      x: e.clientX - rect.left - state.textX,
      y: e.clientY - rect.top - state.textY,
    })
  }, [state.image, state.textX, state.textY])

  const handleFooterMouseDown = useCallback((e: React.MouseEvent) => {
    if (!previewRef.current) return
    e.preventDefault()
    const rect = previewRef.current.getBoundingClientRect()
    setIsDraggingFooter(true)
    // Store the offset from the mouse position to the element's current position
    setDragOffset({
      x: e.clientX - rect.left - state.footerX,
      y: rect.bottom - e.clientY - state.footerY,
    })
  }, [state.footerX, state.footerY])

  const handleDateMouseDown = useCallback((e: React.MouseEvent) => {
    if (!previewRef.current) return
    e.preventDefault()
    const rect = previewRef.current.getBoundingClientRect()
    setIsDraggingDate(true)
    setDragOffset({
      x: e.clientX - rect.left - state.dateX,
      y: e.clientY - rect.top - state.dateY,
    })
  }, [state.dateX, state.dateY])

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!previewRef.current) return
      const rect = previewRef.current.getBoundingClientRect()

      if (isDraggingText) {
        setState(prev => ({
          ...prev,
          textX: e.clientX - rect.left - dragOffset.x,
          textY: e.clientY - rect.top - dragOffset.y,
        }))
      } else if (isDraggingFooter) {
        setState(prev => ({
          ...prev,
          footerX: e.clientX - rect.left - dragOffset.x,
          footerY: rect.bottom - e.clientY - dragOffset.y,
        }))
      } else if (isDraggingDate) {
        setState(prev => ({
          ...prev,
          dateX: e.clientX - rect.left - dragOffset.x,
          dateY: e.clientY - rect.top - dragOffset.y,
        }))
      }
    }

    const handleMouseUp = () => {
      setIsDraggingText(false)
      setIsDraggingFooter(false)
      setIsDraggingDate(false)
    }

    if (isDraggingText || isDraggingFooter || isDraggingDate) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
      return () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
      }
    }
  }, [isDraggingText, isDraggingFooter, isDraggingDate, dragOffset, setState])

  return (
    <div className="w-full max-w-2xl">
      <div
        ref={previewRef}
        data-preview
        className="relative bg-white shadow-2xl overflow-hidden"
      >
        {/* Image Section */}
        {state.image && (
          <div className="w-full relative z-0">
            <img
              src={state.image}
              alt="Post content"
              className="w-full h-auto object-cover block"
            />
            <div
              className="absolute inset-0 mt-auto"
              style={{
                height: '100%',
                background: `linear-gradient(to top, rgba(0,0,0,${state.overlayOpacity}) 0%, rgba(0,0,0,${state.overlayOpacity}) ${state.overlayHeight}%, transparent 100%)`
              }}
            />
          </div>
        )}

        {/* Date Section */}
        {state.showDate && (
          <div
            onMouseDown={handleDateMouseDown}
            className="absolute z-20 top-8 left-0 right-0 text-center cursor-move"
            style={{
              transform: `translate(${state.dateX}px, ${state.dateY}px)`,
            }}
          >
            <div
              className="inline-block px-4 py-2 rounded-full backdrop-blur-md bg-black/30 border border-white/20 text-white font-medium text-sm shadow-lg transform transition-transform hover:scale-105"
              style={{
                fontFamily: state.fontFamily,
                direction: isRTL(state.dateText) ? 'rtl' : 'ltr',
              }}
            >
              {state.dateText || '1st Ramadan'}
            </div>
          </div>
        )}

        {/* Text Section */}
        {state.text && (
          <div
            ref={textElementRef}
            onMouseDown={handleTextMouseDown}
            className={`whitespace-pre-wrap ${state.image ? 'absolute inset-0 z-10 h-full flex flex-col justify-end cursor-move' : ''}`}
            style={{
              padding: state.image ? `0 ${state.padding}px` : `${state.padding}px`,
              paddingBottom: state.image ? `${state.showWatermark ? '180px' : '140px'}` : `${state.padding}px`,
              fontFamily: state.fontFamily,
              fontSize: `${state.fontSize}px`,
              color: state.textColor,
              textAlign: state.textAlign,
              fontWeight: 'bold',
              lineHeight: state.image ? '1.0' : '1.4',
              direction: textDirection,
              ...(state.image && {
                top: `${state.textY}px`,
                transform: `translateY(0)`,
              }),
            }}
          >
            <div className="w-full">
              {state.text.split(/(<mark>.*?<\/mark>)/g).map((part, index) => {
                if (part.startsWith('<mark>') && part.endsWith('</mark>')) {
                  const content = part.slice(6, -7)
                  return (
                    <span
                      key={index}
                      style={{
                        backgroundColor: state.highlightMode === 'text' ? 'transparent' : state.highlightColor,
                        color: state.highlightMode === 'text' ? state.highlightColor : 'inherit',
                        padding: state.highlightMode === 'text' ? '0' : '0 0.0055em',
                        borderRadius: '0.15em',
                        boxDecorationBreak: 'clone',
                        WebkitBoxDecorationBreak: 'clone',
                        lineHeight: '1.3',
                        display: 'inline',
                        verticalAlign: 'baseline',
                      }}
                    >
                      {content}
                    </span>
                  )
                }
                return <span key={index}>{part}</span>
              })}
            </div>
          </div>
        )}

        {/* Social Footer */}
        {state.showWatermark && (
          <div
            ref={footerElementRef}
            onMouseDown={handleFooterMouseDown}
            className={`absolute p-8 flex items-center justify-center gap-3 z-20 cursor-move ${!state.image ? 'border-t border-gray-100' : ''}`}
            style={{
              color: state.image ? '#ffffff' : state.textColor,
              left: '50%',
              bottom: `${state.footerY}px`,
              right: 'auto',
              transform: `translateX(calc(-50% + ${state.footerX}px))`,
            }}
          >
            {/* Avatar */}
            {state.avatarImage && (
              <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-white/20 shadow-lg flex-shrink-0">
                <img src={state.avatarImage} alt="Avatar" className="w-full h-full object-cover" />
              </div>
            )}

            {/* Icons and Handle */}
            <div className="flex flex-col items-center gap-1.5">
              {/* Icons Row */}
              <div className="flex items-center justify-center gap-1">
                {state.activeIcons.twitter && (
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                )}
                {state.activeIcons.instagram && (
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path fillRule="evenodd" d="M12.315 2c2.43 0 2.784.013 3.808.06 1.064.049 1.791.218 2.427.465a4.902 4.902 0 011.772 1.153 4.902 4.902 0 011.153 1.772c.247.636.416 1.363.465 2.427.048 1.067.06 1.407.06 4.123v.08c0 2.643-.012 2.987-.06 4.043-.049 1.064-.218 1.791-.465 2.427a4.902 4.902 0 01-1.153 1.772 4.902 4.902 0 01-1.772 1.153c-.636.247-1.363.416-2.427.465-1.067.048-1.407.06-4.123.06h-.08c-2.643 0-2.987-.012-4.043-.06-1.064-.049-1.791-.218-2.427-.465a4.902 4.902 0 01-1.772-1.153 4.902 4.902 0 01-1.153-1.772c-.247-.636-.416-1.363-.465-2.427-.047-1.024-.06-1.379-.06-3.808v-.63c0-2.43.013-2.784.06-3.808.049-1.064.218-1.791.465-2.427a4.902 4.902 0 011.153-1.772A4.902 4.902 0 015.444 3.33c.636-.247 1.363-.416 2.427-.465C8.901 2.013 9.256 2 11.685 2h.63zm-.081 1.802h-.468c-2.456 0-2.784.011-3.807.058-.975.045-1.504.207-1.857.344-.467.182-.8.398-1.15.748-.35.35-.566.683-.748 1.15-.137.353-.3.882-.344 1.857-.047 1.023-.058 1.351-.058 3.807v.468c0 2.456.011 2.784.058 3.807.045.975.207 1.504.344 1.857.182.466.399.8.748 1.15.35.35.683.566 1.15.748.353.137.882.3 1.857.344 1.054.048 1.37.058 4.041.058h.08c2.597 0 2.917-.01 3.96-.058.976-.045 1.505-.207 1.858-.344.466-.182.8-.398 1.15-.748.35-.35.566-.683.748-1.15.137-.353.3-.882.344-1.857.048-1.055.058-1.37.058-4.041v-.08c0-2.597-.01-2.917-.058-3.96-.045-.976-.207-1.505-.344-1.858a3.097 3.097 0 00-.748-1.15 3.098 3.098 0 00-1.15-.748c-.353-.137-.882-.3-1.857-.344-1.023-.047-1.351-.058-3.807-.058zM12 6.865a5.135 5.135 0 110 10.27 5.135 5.135 0 010-10.27zm0 1.802a3.333 3.333 0 100 6.666 3.333 3.333 0 000-6.666zm5.338-3.205a1.2 1.2 0 110 2.4 1.2 1.2 0 010-2.4z" clipRule="evenodd" />
                  </svg>
                )}
                {state.activeIcons.linkedin && (
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path fillRule="evenodd" d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" clipRule="evenodd" />
                  </svg>
                )}
                {state.activeIcons.github && (
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
                  </svg>
                )}
                {state.activeIcons.youtube && (
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path fillRule="evenodd" d="M19.812 5.418c.861.23 1.538.907 1.768 1.768C21.998 8.806 22 12 22 12s.002 3.194-.42 4.814a2.504 2.504 0 0 1-1.768 1.768c-1.62.42-4.814.42-4.814.42s-3.194 0-4.814-.42a2.505 2.505 0 0 1-1.768-1.768C3.596 15.194 3.596 12 3.596 12s0-3.194.42-4.814a2.507 2.507 0 0 1 1.768-1.768C7.398 4.998 12 4.998 12 4.998s4.602 0 6.212.42zM10 15l5-3-5-3v6z" clipRule="evenodd" />
                  </svg>
                )}
              </div>

              <span className="text-xl font-semibold opacity-90 tracking-wide">{state.socialHandle}</span>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!state.text && !state.image && (
          <div className="flex items-center justify-center h-96 text-gray-400">
            <div className="text-center">
              <p className="text-lg mb-2">Add text and image to get started</p>
              <p className="text-sm">Use the controls on the right</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export { Preview }
