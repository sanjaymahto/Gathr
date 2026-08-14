import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeRaw from 'rehype-raw'
import { cn } from '../../lib/utils'

type MarkdownBodyProps = {
  content: string
  className?: string
}

export const MarkdownBody = ({ content, className }: MarkdownBodyProps) => {
  return (
    <div className={cn('gathr-markdown-body', className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
        {content}
      </ReactMarkdown>
    </div>
  )
}
