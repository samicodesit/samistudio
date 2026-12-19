import * as blobs from '@vercel/blob'
import { createQuiz } from '../lib/quiz-session.mjs'

export default { fetch: createQuiz(blobs, 'https://samistudio.nl') }
