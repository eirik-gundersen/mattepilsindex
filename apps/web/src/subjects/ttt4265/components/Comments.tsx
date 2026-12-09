// Kommentarer til én video. Komponenten er felles (src/shared/video/Comments.tsx); lagringen ligger i lib/comments.ts.
import { Comments as VideoComments, type CommentsProps } from '#/shared/video/Comments'
import { comments } from '../lib/comments'

export function Comments(props: Omit<CommentsProps, 'api' | 'className' | 'title'>) {
  return <VideoComments {...props} api={comments} className="box" />
}
