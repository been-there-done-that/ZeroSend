// Extension bundle
export { MailyKit } from './maily-kit';
export type { MailyKitOptions } from './maily-kit';
export { Color } from './color';
export { HorizontalRule } from './horizontal-rule';
export { LinkCardExtension } from './link-card';
export type { LinkCardOptions } from './link-card';
export { SelectionExtension } from './selection/selection';
export { TrailingNode } from './tailing-node/tailing-node';
export { ImageUploadExtension } from './image-upload/image-upload';
export type { ImageUploadOptions } from './image-upload/image-upload';

// Nodes
export { ButtonExtension } from '../nodes/button/button';
export { ImageExtension } from '../nodes/image/image';
export { LogoExtension } from '../nodes/logo/logo';
export { RepeatExtension } from '../nodes/repeat/repeat';
export { HTMLCodeBlockExtension } from '../nodes/html/html';
export { VariableExtension } from '../nodes/variable/variable';
export type { Variable, Variables, VariableOptions, RenderVariableFunction } from '../nodes/variable/variable';
export { SectionExtension, DEFAULT_SECTION_SHOW_IF_KEY } from '../nodes/section/section';
export { ColumnsExtension } from '../nodes/columns/columns';
export { ColumnExtension } from '../nodes/columns/column';
export { LinkExtension } from '../nodes/link';
export { Footer } from '../nodes/footer';
export { Spacer, DEFAULT_SPACER_HEIGHT } from '../nodes/spacer';
export { HeadingExtension } from '../nodes/heading/heading';
export { ParagraphExtension } from '../nodes/paragraph/paragraph';

// Blocks
export type { BlockItem, BlockGroupItem, CommandProps } from '../blocks/types';

// Slash command
export { SlashCommandExtension } from './slash-command/slash-command';
export { filterSlashCommands } from './slash-command/slash-command-search';

// Utils
export { cn } from '../utils/classname';
export { replaceDeprecatedNode } from '../utils/replace-deprecated';
export { processVariables } from '../utils/variable';
