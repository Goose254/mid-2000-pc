/** L'analyse d'AntiVirus Titan : de vrais noms de fichiers, et des menaces tirées de leur orthographe. */
import type { FsFolderNode } from '@/common/fs';

/** Ce qu'il trouvera, quel que soit le disque. */
export const THREATS = 847;
const NAMES = ['Trojan.Quetsche', 'Ver.Napperon', 'Backdoor.Tupperware', 'Spy.Tricot', 'Win32.Pantoufle', 'Macro.Bigoudi', 'Dialer.Camomille', 'Rootkit.Rosier'];

export interface Threat {
  path: string;
  name: string;
}

/** Fichiers du disque, documents d'abord : c'est là que ça fait peur. */
export const threatsOn = (root: FsFolderNode, limit = 160): Threat[] => {
  const paths: string[] = [];
  const visit = (folder: FsFolderNode, path: string): void =>
    folder.children.forEach((node) => {
      const own = `${path}\\${node.name}`;
      if (node.type === 'folder') visit(node, own);
      else if (!node.hidden) paths.push(own);
    });
  visit(root, 'C:');
  const isPersonal = (path: string) => /^C:\\(Mes documents|Documents and Settings)/i.test(path);
  return [...paths.filter(isPersonal), ...paths.filter((path) => !isPersonal(path))].slice(0, limit).map((path) => {
    const sum = [...path].reduce((total, letter) => total + letter.charCodeAt(0), 0);
    return { path, name: `${NAMES[sum % NAMES.length]}.${String.fromCharCode(65 + (sum % 26))}` };
  });
};
