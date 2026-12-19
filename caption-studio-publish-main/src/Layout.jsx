import { useLocation } from 'react-router-dom'
import './styles/inter.css'
import './styles/plus-jakarta-sans.css'
import './styles/layout.css'

const editorFonts = '/fonts/editor/editor.css'

export default function Layout({ children }) {
  const { pathname } = useLocation()
  const isEditor = pathname.toLowerCase().replace(/\/+$/, '') === '/dashboard'
  return (
    <>
      {isEditor && <link rel="stylesheet" href={editorFonts} />}
      {children}
    </>
  )
}
