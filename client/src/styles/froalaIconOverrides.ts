import FroalaEditor from 'froala-editor';

import BoldBorderFilledIcon from '@/assets/icons/BoldBorderFilled.svg';
import ItalicBorderFilledIcon from '@/assets/icons/ItalicBorderFilled.svg';
import UnderlineBorderFilledIcon from '@/assets/icons/UnderlineBorderFilled.svg';
import TextAlignLeftIcon from '@/assets/icons/TextAlignLeftBorderFilled.svg';
import TextAlignCenterIcon from '@/assets/icons/TextAlignCenterBorderFilled.svg';
import TextAlignRightIcon from '@/assets/icons/TextAlignRightBorderFilled.svg';
import TextAlignJustifyIcon from '@/assets/icons/TextAlignJustifyBorderFilled.svg';
import BulletsBorderFilledIcon from '@/assets/icons/BulletsBorderFilled.svg';
import NumberedListBorderFilledIcon from '@/assets/icons/NumberedListBorderFilled.svg';
import LinkBorderFilledIcon from '@/assets/icons/LinkBorderFilled.svg';
import ImageBorderFilledIcon from '@/assets/icons/ImageBorderFilled.svg';
import TableBorderFilledIcon from '@/assets/icons/TableBorderFilled.svg';
import MoreAppsBorderFilledIcon from '@/assets/icons/MoreAppsBorderFilled.svg';
import MoreHorizontalBorderFilledIcon from '@/assets/icons/MoreHorizontalBorderFilled.svg';
import AttachFileBorderFilledIcon from '@/assets/icons/AttachFileBorderFilled.svg';
import GridViewBorderFilledIcon from '@/assets/icons/GridViewBorderFilled.svg';
import DeleteBorderFilledIcon from '@/assets/icons/DeleteBorderFilled.svg';
import HelpBorderFilledIcon from '@/assets/icons/HelpBorderFilled.svg';

FroalaEditor.DefineIconTemplate('asset_img', '<img class="fr-asset-icon" src="[SRC]" />');

const iconMap: Record<string, string> = {
  bold: BoldBorderFilledIcon,
  italic: ItalicBorderFilledIcon,
  underline: UnderlineBorderFilledIcon,
  alignLeft: TextAlignLeftIcon,
  alignCenter: TextAlignCenterIcon,
  alignRight: TextAlignRightIcon,
  alignJustify: TextAlignJustifyIcon,
  formatUL: BulletsBorderFilledIcon,
  formatOL: NumberedListBorderFilledIcon,
  formatOLSimple: NumberedListBorderFilledIcon,
  insertLink: LinkBorderFilledIcon,
  insertImage: ImageBorderFilledIcon,
  insertTable: TableBorderFilledIcon,
  insertFile: AttachFileBorderFilledIcon,
  insertMore: MoreAppsBorderFilledIcon,
  moreText: MoreHorizontalBorderFilledIcon,
  moreParagraph: MoreHorizontalBorderFilledIcon,
  moreRich: MoreHorizontalBorderFilledIcon,
  moreMisc: MoreHorizontalBorderFilledIcon,
  insertAll: MoreAppsBorderFilledIcon,
  imageManager: GridViewBorderFilledIcon,
  clearFormatting: DeleteBorderFilledIcon,
  help: HelpBorderFilledIcon,
};

Object.entries(iconMap).forEach(([name, src]) => {
  FroalaEditor.DefineIcon(name, { template: 'asset_img', SRC: src });
});

export const froalaIconMap = iconMap;

export const undoRedoHandlers: {
  handleUndo: (() => void) | null;
  handleRedo: (() => void) | null;
} = {
  handleUndo: null,
  handleRedo: null,
};

FroalaEditor.DefineIconTemplate(
  'svg_inline',
  '[SVG]',
);

FroalaEditor.DefineIcon('customUndo', {
  template: 'svg_inline',
  SVG: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18"><path d="M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z" fill="currentColor"/></svg>',
});

FroalaEditor.DefineIcon('customRedo', {
  template: 'svg_inline',
  SVG: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18"><path d="M18.4 10.6C16.55 8.99 14.15 8 11.5 8c-4.65 0-8.58 3.03-9.96 7.22L3.9 16c1.05-3.19 4.05-5.5 7.6-5.5 1.95 0 3.73.72 5.12 1.88L13 16h9V7l-3.6 3.6z" fill="currentColor"/></svg>',
});

FroalaEditor.RegisterCommand('customUndo', {
  title: 'Undo',
  focus: false,
  undo: false,
  refreshAfterCallback: false,
  callback: function () {
    if (undoRedoHandlers.handleUndo) {
      undoRedoHandlers.handleUndo();
    }
  },
});

FroalaEditor.RegisterCommand('customRedo', {
  title: 'Redo',
  focus: false,
  undo: false,
  refreshAfterCallback: false,
  callback: function () {
    if (undoRedoHandlers.handleRedo) {
      undoRedoHandlers.handleRedo();
    }
  },
});

export {};
