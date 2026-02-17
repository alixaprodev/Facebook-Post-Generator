export interface EditorState {
  text: string
  image: string | null
  fontFamily: string
  fontSize: number
  padding: number
  backgroundColor: string
  textColor: string
  textAlign: 'left' | 'center' | 'right'
  highlightColor: string
  overlayOpacity: number
  overlayHeight: number
  showWatermark: boolean
  avatarImage: string | null
  socialHandle: string
  activeIcons: {
    twitter: boolean
    instagram: boolean
    linkedin: boolean
    github: boolean
    youtube: boolean
  }
  textX: number
  textY: number
  footerX: number
  footerY: number
  showDate: boolean
  dateText: string
  dateX: number
  dateY: number
  highlightMode: 'background' | 'text'
}
