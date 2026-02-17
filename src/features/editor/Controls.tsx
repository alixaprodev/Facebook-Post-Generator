import { useRef, useCallback } from 'react'
import { Upload, Download, Type, Image as ImageIcon, Palette, AlignLeft, AlignCenter, AlignRight, Highlighter, X, Twitter, Instagram, Linkedin, Github, Youtube } from 'lucide-react'
import { EditorState } from './types'
import { toPng } from 'html-to-image'

interface ControlsProps {
  state: EditorState
  setState: React.Dispatch<React.SetStateAction<EditorState>>
}

const FONTS = [
  { name: 'Arial', value: 'Arial, sans-serif' },
  { name: 'Helvetica', value: 'Helvetica, Arial, sans-serif' },
  { name: 'Impact', value: 'Impact, Charcoal, sans-serif' },
  { name: 'Georgia', value: 'Georgia, serif' },
  { name: 'Times New Roman', value: '"Times New Roman", Times, serif' },
  { name: 'Comic Sans MS', value: '"Comic Sans MS", cursive' },
  { name: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
  { name: 'Trebuchet MS', value: '"Trebuchet MS", Helvetica, sans-serif' },
  { name: 'Noto Sans Arabic', value: '"Noto Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif' },
  { name: 'Noto Nastaliq Urdu (Pashto)', value: '"Noto Nastaliq Urdu", "Noto Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif' },
  { name: 'Gulzar (Pashto Header)', value: '"Gulzar", "Noto Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif' },
  { name: 'Amiri (Classic)', value: '"Amiri", "Noto Sans Arabic", "Segoe UI", Tahoma, Arial, serif' },
  { name: 'Lateef (Elegant)', value: '"Lateef", "Noto Sans Arabic", "Segoe UI", Tahoma, Arial, cursive' },
  { name: 'Mirza (Modern)', value: '"Mirza", "Noto Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif' },
  { name: 'Scheherazade New', value: '"Scheherazade New", "Noto Sans Arabic", "Segoe UI", Tahoma, Arial, serif' },
  { name: 'Rubik (Clean)', value: '"Rubik", "Noto Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif' },
  { name: 'Tahoma', value: 'Tahoma, "Segoe UI", Arial, sans-serif' },
  { name: 'Segoe UI', value: '"Segoe UI", Tahoma, Arial, sans-serif' },
]

const HIGHLIGHT_COLORS = [
  { name: 'Amber', value: '#F59E0B' },
  { name: 'Orange', value: '#F97316' },
  { name: 'Green', value: '#22C55E' },
  { name: 'Blue', value: '#3B82F6' },
  { name: 'Pink', value: '#EC4899' },
  { name: 'Purple', value: '#8B5CF6' },
]

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'but', 'by', 'for', 'from', 'has', 'have',
  'how', 'i', 'if', 'in', 'is', 'it', 'its', 'of', 'on', 'or', 'that', 'the', 'this',
  'to', 'was', 'we', 'what', 'when', 'who', 'why', 'with', 'you', 'your'
])

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Detect if text contains RTL characters (Arabic, Pashto, Urdu, etc.)
const isRTL = (text: string): boolean => {
  // Remove HTML tags for detection
  const cleanText = text.replace(/<[^>]*>/g, '')
  // Check for Arabic/Pashto/Urdu characters (Arabic script range)
  const rtlPattern = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/
  return rtlPattern.test(cleanText)
}

export default function Controls({ state, setState }: ControlsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const textDirection = isRTL(state.text) ? 'rtl' : 'ltr'

  const handleImageUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setState(prev => ({ ...prev, image: reader.result as string }))
      }
      reader.readAsDataURL(file)
    }
  }, [setState])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const file = e.dataTransfer.files?.[0]
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setState(prev => ({ ...prev, image: reader.result as string }))
      }
      reader.readAsDataURL(file)
    }
  }, [setState])

  const handleHighlight = useCallback(() => {
    const textarea = textareaRef.current
    if (!textarea) return

    const start = textarea.selectionStart
    const end = textarea.selectionEnd

    if (start === end) return

    const text = state.text
    const before = text.substring(0, start)
    const selected = text.substring(start, end)
    const after = text.substring(end)

    const newText = `${before}<mark>${selected}</mark>${after}`

    setState(prev => ({ ...prev, text: newText }))

    // Restore selection on next tick if needed, but for now simple update
    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus()
        textareaRef.current.setSelectionRange(start, end + 13) // 13 is length of <mark></mark>
      }
    })
  }, [state.text, setState])

  const handleAutoHighlight = useCallback(() => {
    if (!state.text.trim()) return

    const rawText = state.text.replace(/<\/?mark>/g, '')

    // Match both English and Arabic script (Pashto/Arabic/Urdu) characters
    // Arabic script ranges: \u0600-\u06FF \u0750-\u077F \u08A0-\u08FF \uFB50-\uFDFF \uFE70-\uFEFF
    const isRTLText = isRTL(rawText)

    let matches: string[] = []
    if (isRTLText) {
      // For Arabic script: match sequences of Arabic characters, numbers, and whitespace separators
      // This regex matches words in Arabic script (including Pashto/Urdu)
      matches = rawText.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+/g) ?? []
    } else {
      // For English: match English letters and numbers
      matches = rawText.match(/[A-Za-z0-9]+(?:'[A-Za-z0-9]+)?/g) ?? []
    }

    const uniqueWords = Array.from(new Set(isRTLText ? matches : matches.map(word => word.toLowerCase())))

    const scored = uniqueWords.map(word => {
      const isNumber = /^\d+$/.test(word)
      const scoreBase = isNumber ? 100 : word.length
      return { word, score: STOP_WORDS.has(word) ? 0 : scoreBase }
    })

    // Filter eligible words (score > 3, exclude stop words and very short words)
    const eligibleWords = scored
      .filter(item => item.score > 3)
      .map(item => item.word)

    if (eligibleWords.length === 0) return

    // Proper Fisher-Yates shuffle for better randomization
    const shuffled = [...eligibleWords]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }

    // Select up to 3 random words
    const topWords = shuffled.slice(0, Math.min(3, shuffled.length))

    if (topWords.length === 0) return

    let highlighted = rawText
    topWords.forEach(word => {
      // For Arabic script, don't use word boundaries as they don't work well with RTL languages
      // Instead, match the word directly with proper escaping
      if (isRTLText) {
        // Escape the word and match it, but avoid matching inside existing mark tags
        const pattern = new RegExp(`(${escapeRegExp(word)})`, 'g')
        highlighted = highlighted.replace(pattern, match => `<mark>${match}</mark>`)
      } else {
        const pattern = new RegExp(`\\b${escapeRegExp(word)}\\b`, 'gi')
        highlighted = highlighted.replace(pattern, match => `<mark>${match}</mark>`)
      }
    })

    setState(prev => ({ ...prev, text: highlighted }))
  }, [state.text, setState])

  const handleClearHighlight = useCallback(() => {
    const textWithoutHighlight = state.text.replace(/<\/?mark>/g, '')
    setState(prev => ({ ...prev, text: textWithoutHighlight }))
  }, [state.text, setState])

  const handleExport = useCallback(async () => {
    const previewElement = document.querySelector('[data-preview]') as HTMLElement
    if (!previewElement) return

    try {
      const dataUrl = await toPng(previewElement, {
        quality: 1.0,
        pixelRatio: 2,
        backgroundColor: state.backgroundColor,
      })

      const link = document.createElement('a')
      link.download = `viral-post-${Date.now()}.png`
      link.href = dataUrl
      link.click()
    } catch (error) {
      console.error('Error exporting image:', error)
      alert('Failed to export image. Please try again.')
    }
  }, [state.backgroundColor])

  return (

    <div className="h-full flex flex-col">
      {/* Controls Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Export Button */}
        <div className="bg-gradient-to-r from-primary-500 to-primary-600 rounded-lg p-4">
          <button
            onClick={handleExport}
            className="w-full flex items-center justify-center gap-2 bg-white text-primary-600 font-semibold py-3 px-4 rounded-lg hover:bg-primary-50 transition-colors"
          >
            <Download className="w-5 h-5" />
            Export as PNG
          </button>
        </div>

        {/* Image Upload */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-gray-700 font-semibold">
            <ImageIcon className="w-5 h-5 text-primary-600" />
            <span>Image</span>
          </div>
          <div
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary-400 transition-colors cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="w-8 h-8 mx-auto text-gray-400 mb-2" />
            <p className="text-sm text-gray-600 mb-1">
              Click or drag image here
            </p>
            <p className="text-xs text-gray-400">PNG, JPG, GIF up to 10MB</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
          </div>
          {state.image && (
            <button
              onClick={() => setState(prev => ({ ...prev, image: null }))}
              className="w-full text-sm text-red-600 hover:text-red-700 py-2"
            >
              Remove Image
            </button>
          )}
        </div>

        {/* Date / Header Input */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-gray-700 font-semibold">
              <Type className="w-5 h-5 text-primary-600" />
              <span>Date / Header</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={state.showDate}
                onChange={(e) => setState(prev => ({ ...prev, showDate: e.target.checked }))}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
            </label>
          </div>

          {state.showDate && (
            <div className="space-y-2">
              <input
                type="text"
                value={state.dateText}
                onChange={(e) => setState(prev => ({ ...prev, dateText: e.target.value }))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="e.g. 1st Ramadan"
                style={{ direction: isRTL(state.dateText) ? 'rtl' : 'ltr' }}
              />
            </div>
          )}
        </div>

        {/* Text Input */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-gray-700 font-semibold">
              <Type className="w-5 h-5 text-primary-600" />
              <span> Content</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleAutoHighlight}
                className="flex items-center gap-1 text-sm bg-orange-100 text-orange-800 px-2 py-1 rounded hover:bg-orange-200 transition-colors"
                title="Auto highlight key words"
              >
                <Highlighter className="w-4 h-4" />
                Auto
              </button>
              <button
                onClick={handleHighlight}
                className="flex items-center gap-1 text-sm bg-yellow-100 text-yellow-800 px-2 py-1 rounded hover:bg-yellow-200 transition-colors"
                title="Highlight selected text"
              >
                <Highlighter className="w-4 h-4" />
                Highlight
              </button>
              <button
                onClick={handleClearHighlight}
                className="flex items-center justify-center w-7 h-7 text-sm bg-gray-100 text-gray-600 rounded hover:bg-gray-200 transition-colors"
                title="Clear all highlights"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <textarea
            ref={textareaRef}
            value={state.text}
            onChange={(e) => setState(prev => ({ ...prev, text: e.target.value }))}
            placeholder="Enter your viral post text here... Select text or use Auto highlight!"
            style={{ fontFamily: state.fontFamily, direction: textDirection }}
            className="w-full h-32 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
          />
          <p className="text-xs text-gray-500">
            Tip: Select text to highlight, or click "Auto" for quick emphasis
          </p>
        </div>

        {/* Highlight Color */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-gray-700 font-semibold">
            <Highlighter className="w-5 h-5 text-primary-600" />
            <span>Highlight Style & Color</span>
          </div>

          {/* Highlight Mode Toggle */}
          <div className="flex gap-2 mb-3">
            <button
              onClick={() => setState(prev => ({ ...prev, highlightMode: 'background' }))}
              className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${state.highlightMode === 'background'
                  ? 'bg-primary-100 text-primary-700 ring-2 ring-primary-500 ring-offset-2'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
            >
              Background
            </button>
            <button
              onClick={() => setState(prev => ({ ...prev, highlightMode: 'text' }))}
              className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${state.highlightMode === 'text'
                  ? 'bg-primary-100 text-primary-700 ring-2 ring-primary-500 ring-offset-2'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
            >
              Text Color
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {HIGHLIGHT_COLORS.map(color => (
              <button
                key={color.value}
                onClick={() => setState(prev => ({ ...prev, highlightColor: color.value }))}
                className={`px-3 py-2 rounded-lg border-2 text-sm transition-colors ${state.highlightColor === color.value
                  ? 'border-primary-600 text-primary-700 bg-primary-50'
                  : 'border-gray-200 hover:border-gray-300 text-gray-700'
                  }`}
                title={color.name}
              >
                <span className="inline-flex items-center gap-2">
                  <span className="w-4 h-4 rounded-sm border border-gray-200" style={{ backgroundColor: color.value }} />
                  {color.name}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Font Selection */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-gray-700 font-semibold">
            <Type className="w-5 h-5 text-primary-600" />
            <span>Font Family</span>
          </div>
          <select
            value={state.fontFamily}
            onChange={(e) => setState(prev => ({ ...prev, fontFamily: e.target.value }))}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          >
            {FONTS.map(font => (
              <option key={font.value} value={font.value}>
                {font.name}
              </option>
            ))}
          </select>
        </div>

        {/* Font Size */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-gray-700 font-semibold">Font Size</span>
            <span className="text-sm text-gray-500">{state.fontSize}px</span>
          </div>
          <input
            type="range"
            min="24"
            max="120"
            value={state.fontSize}
            onChange={(e) => setState(prev => ({ ...prev, fontSize: parseInt(e.target.value) }))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-600"
          />
        </div>

        {/* Text Alignment */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-gray-700 font-semibold">
            <AlignLeft className="w-5 h-5 text-primary-600" />
            <span>Text Alignment</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setState(prev => ({ ...prev, textAlign: 'left' }))}
              className={`flex-1 py-2 px-4 rounded-lg border-2 transition-colors ${state.textAlign === 'left'
                ? 'border-primary-600 bg-primary-50 text-primary-700'
                : 'border-gray-300 hover:border-gray-400'
                }`}
            >
              <AlignLeft className="w-5 h-5 mx-auto" />
            </button>
            <button
              onClick={() => setState(prev => ({ ...prev, textAlign: 'center' }))}
              className={`flex-1 py-2 px-4 rounded-lg border-2 transition-colors ${state.textAlign === 'center'
                ? 'border-primary-600 bg-primary-50 text-primary-700'
                : 'border-gray-300 hover:border-gray-400'
                }`}
            >
              <AlignCenter className="w-5 h-5 mx-auto" />
            </button>
            <button
              onClick={() => setState(prev => ({ ...prev, textAlign: 'right' }))}
              className={`flex-1 py-2 px-4 rounded-lg border-2 transition-colors ${state.textAlign === 'right'
                ? 'border-primary-600 bg-primary-50 text-primary-700'
                : 'border-gray-300 hover:border-gray-400'
                }`}
            >
              <AlignRight className="w-5 h-5 mx-auto" />
            </button>
          </div>
        </div>

        {/* Padding */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-gray-700 font-semibold">Padding</span>
            <span className="text-sm text-gray-500">{state.padding}px</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={state.padding}
            onChange={(e) => setState(prev => ({ ...prev, padding: parseInt(e.target.value) }))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-600"
          />
        </div>

        {/* Text Color */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-gray-700 font-semibold">
            <Palette className="w-5 h-5 text-primary-600" />
            <span>Text Color</span>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={state.textColor}
              onChange={(e) => setState(prev => ({ ...prev, textColor: e.target.value }))}
              className="w-16 h-12 rounded-lg border-2 border-gray-300 cursor-pointer"
            />
            <input
              type="text"
              value={state.textColor}
              onChange={(e) => setState(prev => ({ ...prev, textColor: e.target.value }))}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="#000000"
            />
          </div>
        </div>

        {/* Overlay Controls (Only when image is present) */}
        {state.image && (
          <div className="space-y-4 border-t border-gray-200 pt-4">
            <div className="flex items-center gap-2 text-gray-700 font-semibold">
              <Palette className="w-5 h-5 text-primary-600" />
              <span>Gradient Overlay</span>
            </div>

            {/* Opacity */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Darkness</span>
                <span className="text-xs text-gray-400">{Math.round(state.overlayOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={state.overlayOpacity * 100}
                onChange={(e) => setState(prev => ({ ...prev, overlayOpacity: parseInt(e.target.value) / 100 }))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-600"
              />
            </div>

            {/* Height (Position) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Gradient Height</span>
                <span className="text-xs text-gray-400">{state.overlayHeight}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={state.overlayHeight}
                onChange={(e) => setState(prev => ({ ...prev, overlayHeight: parseInt(e.target.value) }))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-600"
              />
            </div>
          </div>
        )}

        {/* Social Footer */}
        <div className="space-y-3 border-t border-gray-200 pt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-gray-700 font-semibold">
              <Twitter className="w-5 h-5 text-primary-600" />
              <span>Social Footer</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={state.showWatermark}
                onChange={(e) => setState(prev => ({ ...prev, showWatermark: e.target.checked }))}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
            </label>
          </div>

          {state.showWatermark && (
            <div className="space-y-4">
              {/* Avatar Upload */}
              <div className="space-y-2">
                <span className="text-sm font-medium text-gray-700">Avatar / Logo</span>
                <div className="flex items-center gap-4">
                  <div
                    className="w-12 h-12 rounded-full bg-gray-100 border-2 border-dashed border-gray-300 flex items-center justify-center cursor-pointer hover:border-primary-500 overflow-hidden"
                    onClick={() => {
                      const input = document.createElement('input')
                      input.type = 'file'
                      input.accept = 'image/*'
                      input.onchange = (e) => {
                        const file = (e.target as HTMLInputElement).files?.[0]
                        if (file) {
                          const reader = new FileReader()
                          reader.onloadend = () => {
                            setState(prev => ({ ...prev, avatarImage: reader.result as string }))
                          }
                          reader.readAsDataURL(file)
                        }
                      }
                      input.click()
                    }}
                  >
                    {state.avatarImage ? (
                      <img src={state.avatarImage} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <Upload className="w-4 h-4 text-gray-400" />
                    )}
                  </div>
                  {state.avatarImage && (
                    <button
                      onClick={() => setState(prev => ({ ...prev, avatarImage: null }))}
                      className="text-xs text-red-600 hover:text-red-700"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              {/* Icons Selection */}
              <div className="space-y-2">
                <span className="text-sm font-medium text-gray-700">Display Icons</span>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'twitter', Icon: Twitter, label: 'Twitter' },
                    { id: 'instagram', Icon: Instagram, label: 'Instagram' },
                    { id: 'linkedin', Icon: Linkedin, label: 'LinkedIn' },
                    { id: 'github', Icon: Github, label: 'GitHub' },
                    { id: 'youtube', Icon: Youtube, label: 'YouTube' },
                  ].map(({ id, Icon, label }) => (
                    <button
                      key={id}
                      onClick={() => setState(prev => ({
                        ...prev,
                        activeIcons: {
                          ...prev.activeIcons,
                          [id]: !prev.activeIcons[id as keyof typeof prev.activeIcons]
                        }
                      }))}
                      className={`p-2 rounded-lg border-2 transition-colors flex items-center gap-1 ${state.activeIcons[id as keyof typeof state.activeIcons]
                        ? 'border-primary-600 bg-primary-50 text-primary-700'
                        : 'border-gray-200 hover:border-gray-300 text-gray-400'
                        }`}
                      title={label}
                    >
                      <Icon className="w-4 h-4" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Handle Input */}
              <div className="space-y-1">
                <span className="text-sm font-medium text-gray-700">Username / Handle</span>
                <input
                  type="text"
                  value={state.socialHandle}
                  onChange={(e) => setState(prev => ({ ...prev, socialHandle: e.target.value }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="@yourhandle"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
