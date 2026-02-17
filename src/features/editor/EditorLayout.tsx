import { EditorState } from './types'
import Preview from './Preview'
import Controls from './Controls'

interface EditorLayoutProps {
  state: EditorState
  setState: React.Dispatch<React.SetStateAction<EditorState>>
}

export default function EditorLayout({ state, setState }: EditorLayoutProps) {
  return (
    <div className="flex h-screen overflow-hidden">
      {/* Controls Sidebar */}
      <div className="w-96 bg-white border-r border-gray-200 overflow-y-auto scrollbar-hide">
        <Controls state={state} setState={setState} />
      </div>

      {/* Main Preview Area */}
      <div className="flex-1 flex items-center justify-center p-8 bg-gray-50">
        <Preview state={state} setState={setState} />
      </div>
    </div>
  )
}
