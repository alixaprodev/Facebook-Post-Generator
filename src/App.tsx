import { useState } from 'react'
import EditorLayout from './features/editor/EditorLayout'
import { EditorState } from './features/editor/types'

function App() {
  const [editorState, setEditorState] = useState<EditorState>(() => ({
    text: '',
    image: '/coding/sample.png',
    fontFamily: 'Tahoma, "Segoe UI", Arial, sans-serif',
    fontSize: 48,
    padding: 40,
    backgroundColor: '#ffffff',
    textColor: '#ffffff',
    textAlign: 'center',
    highlightColor: '#F59E0B', // Amber from HIGHLIGHT_COLORS
    overlayOpacity: 1.0,
    overlayHeight: 35,
    showWatermark: true,
    avatarImage: '/coding/sample.png',
    socialHandle: '@username',
    activeIcons: {
      twitter: true,
      instagram: true,
      linkedin: true,
      github: true,
      youtube: true,
    },
    textX: 0,
    textY: 0,
    footerX: 0,
    footerY: 0,
    showDate: false,
    dateText: '',
    dateX: 0,
    dateY: 0,
    highlightMode: 'background',
  }))

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <EditorLayout state={editorState} setState={setEditorState} />
    </div>
  )
}

export default App
