/** Icônes que « Changer d'icône » propose pour un dossier. */
import Accessibility from '@/assets/icons/accessibility.svg';
import AdminTools from '@/assets/icons/admin-tools.svg';
import AudioFile from '@/assets/icons/audio-file.svg';
import Briefcase from '@/assets/icons/briefcase.svg';
import CdRom from '@/assets/icons/cd-rom.svg';
import Clock from '@/assets/icons/clock.svg';
import Computer from '@/assets/icons/my-computer.svg';
import Favorites from '@/assets/icons/favorites.svg';
import Floppy from '@/assets/icons/floppy-drive.svg';
import Folder from '@/assets/icons/folder.svg';
import Gamepad from '@/assets/icons/gamepad.svg';
import Help from '@/assets/icons/help.svg';
import Image from '@/assets/icons/image-file.svg';
import InternetExplorer from '@/assets/icons/internet-explorer.svg';
import LocalDisk from '@/assets/icons/local-disk.svg';
import Movie from '@/assets/icons/movie-maker.svg';
import Music from '@/assets/icons/my-music.svg';
import Network from '@/assets/icons/network-places.svg';
import Pictures from '@/assets/icons/my-pictures.svg';
import Printer from '@/assets/icons/printer.svg';
import Program from '@/assets/icons/program-folder.svg';
import RecycleBin from '@/assets/icons/recycle-bin.svg';
import Search from '@/assets/icons/search.svg';
import Security from '@/assets/icons/security.svg';
import SharedFolder from '@/assets/icons/shared-folder.svg';
import Text from '@/assets/icons/text-document.svg';
import Users from '@/assets/icons/user-accounts.svg';

export const FOLDER_ICON_CHOICES: Record<string, string> = {
  folder: Folder, program: Program, shared: SharedFolder, pictures: Pictures, music: Music, favorites: Favorites, briefcase: Briefcase,
  text: Text, image: Image, audio: AudioFile, movie: Movie, gamepad: Gamepad, computer: Computer, disk: LocalDisk, floppy: Floppy,
  cd: CdRom, network: Network, internet: InternetExplorer, printer: Printer, recycleBin: RecycleBin, search: Search, help: Help,
  users: Users, security: Security, tools: AdminTools, accessibility: Accessibility, clock: Clock,
};
