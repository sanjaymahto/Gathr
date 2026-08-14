import {
  MDXEditor,
  type MDXEditorMethods,
  headingsPlugin,
  listsPlugin,
  quotePlugin,
  thematicBreakPlugin,
  markdownShortcutPlugin,
  linkPlugin,
  linkDialogPlugin,
  imagePlugin,
  tablePlugin,
  codeBlockPlugin,
  codeMirrorPlugin,
  toolbarPlugin,
  UndoRedo,
  BoldItalicUnderlineToggles,
  CodeToggle,
  BlockTypeSelect,
  ListsToggle,
  CreateLink,
  InsertImage,
  InsertTable,
  InsertCodeBlock,
  ChangeCodeMirrorLanguage,
  ConditionalContents,
  Separator,
} from '@mdxeditor/editor'
import '@mdxeditor/editor/style.css'
import './mdx-editor-theme.css'
import { forwardRef, useMemo } from 'react'
import { useUiStore } from '../../stores/uiStore'
import { cn } from '../../lib/utils'
import { createMySpaceImageUploadHandler } from './imageUpload'

const CODE_BLOCK_LANGUAGES: Record<string, string> = {
  txt: 'Plain text',
  js: 'JavaScript',
  jsx: 'JavaScript (React)',
  ts: 'TypeScript',
  tsx: 'TypeScript (React)',
  python: 'Python',
  go: 'Go',
  rust: 'Rust',
  java: 'Java',
  css: 'CSS',
  html: 'HTML',
  json: 'JSON',
  bash: 'Bash',
  sql: 'SQL',
  yaml: 'YAML',
  markdown: 'Markdown',
}

type MarkdownEditorProps = {
  markdown: string
  onChange?: (markdown: string) => void
  onImageError?: (message: string) => void
  placeholder?: string
  className?: string
  readOnly?: boolean
}

export const MarkdownEditor = forwardRef<MDXEditorMethods, MarkdownEditorProps>(
  (
    { markdown, onChange, onImageError, placeholder, className, readOnly = false },
    ref,
  ) => {
    const theme = useUiStore((state) => state.theme)
    const isDark = theme === 'dark'
    const imageUploadHandler = useMemo(
      () => createMySpaceImageUploadHandler(onImageError),
      [onImageError],
    )

    return (
      <MDXEditor
        ref={ref}
        markdown={markdown}
        onChange={onChange}
        readOnly={readOnly}
        placeholder={placeholder ?? 'Type something…'}
        className={cn(
          'gathr-mdx-editor gathr-mdx-editor--notion',
          isDark && 'dark-theme',
          className,
        )}
        contentEditableClassName="gathr-mdx-content"
        plugins={[
          headingsPlugin(),
          listsPlugin(),
          quotePlugin(),
          thematicBreakPlugin(),
          linkPlugin(),
          linkDialogPlugin(),
          imagePlugin({
            imageUploadHandler,
          }),
          tablePlugin(),
          codeBlockPlugin({ defaultCodeBlockLanguage: 'txt' }),
          codeMirrorPlugin({ codeBlockLanguages: CODE_BLOCK_LANGUAGES }),
          markdownShortcutPlugin(),
          ...(readOnly
            ? []
            : [
                toolbarPlugin({
                  toolbarContents: () => (
                    <ConditionalContents
                      options={[
                        {
                          when: (editor) => editor?.editorType === 'codeblock',
                          contents: () => <ChangeCodeMirrorLanguage />,
                        },
                        {
                          fallback: () => (
                            <>
                              <UndoRedo />
                              <Separator />
                              <BoldItalicUnderlineToggles />
                              <CodeToggle />
                              <Separator />
                              <BlockTypeSelect />
                              <Separator />
                              <ListsToggle />
                              <Separator />
                              <CreateLink />
                              <InsertImage />
                              <InsertTable />
                              <InsertCodeBlock />
                            </>
                          ),
                        },
                      ]}
                    />
                  ),
                }),
              ]),
        ]}
      />
    )
  },
)

MarkdownEditor.displayName = 'MarkdownEditor'
