import AudioIcon from '@/assets/icons/audio-file.svg';
import MusicIcon from '@/assets/icons/cd-audio.svg';
import BlankIcon from '@/assets/icons/cd-r.svg';
import MixedIcon from '@/assets/icons/file-blank.svg';
import ImageIcon from '@/assets/icons/image-file.svg';
import type { Content } from './autoPlay';

/** Icône de chaque contenu de disque. */
export const CONTENT_ICONS: Record<Content, string> = { music: MusicIcon, pictures: ImageIcon, audio: AudioIcon, blank: BlankIcon, mixed: MixedIcon };
