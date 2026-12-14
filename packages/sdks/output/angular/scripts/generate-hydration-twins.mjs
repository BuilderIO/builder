import fs from 'fs';
import path from 'path';

const SRC = './src';
const TWINS_FILE = `${SRC}/components/hydration-twins.ts`;
const NG_CONTENT = /<ng-content\s*>\s*<\/ng-content>/g;
const OUTLET = `<ng-container *ngTemplateOutlet="builderChildren()"></ng-container>`;

/**
 * Components whose template projects children (`<ng-content>`). Each gets a twin that renders
 * the children from a `builderChildren` template, which Angular can hydrate. Projected DOM nodes
 * (what `ngComponentOutlet` gets from `content`) make server rendering fail with NG0503.
 */
const PROJECTING_COMPONENTS = [
  'components/dynamic-div.ts',
  'blocks/section/section.ts',
  'blocks/fragment/fragment.ts',
  'blocks/image/image.ts',
  'blocks/video/video.ts',
  'blocks/form/form/form.ts',
];

/** Index right after the string/template literal or bracketed value that starts at `start`. */
const skipValue = (src, start) => {
  const open = src[start];
  if (open === '`' || open === "'" || open === '"') {
    for (let i = start + 1; i < src.length; i++) {
      if (src[i] === '\\') i++;
      else if (src[i] === open) return i + 1;
    }
  } else if (open === '[') {
    let i = start + 1;
    while (src[i] !== ']') {
      if ('`\'"'.includes(src[i])) i = skipValue(src, i);
      else i++;
    }
    return i + 1;
  }
  throw new Error(
    `Unexpected value starting at ${start}: ${src.slice(start, start + 20)}`
  );
};

/** Raw source of a property in the first `@Component({...})` decorator, or undefined. */
const getDecoratorProp = (src, name) => {
  const decoratorStart = src.indexOf('@Component(');
  const match = new RegExp(`\\n\\s*${name}:\\s*`).exec(
    src.slice(decoratorStart)
  );
  if (!match) return undefined;
  const start = decoratorStart + match.index + match[0].length;
  return src.slice(start, skipValue(src, start));
};

const toRelativeImport = (from, to) => {
  const rel = path
    .relative(path.dirname(from), to.replace(/\.ts$/, ''))
    .replace(/\\/g, '/');
  return rel.startsWith('.') ? rel : `./${rel}`;
};

const readComponent = (file) => {
  const fullPath = `${SRC}/${file}`;
  const source = fs.readFileSync(fullPath, 'utf8');
  const className = /export default class (\w+)/.exec(source)?.[1];
  const template = getDecoratorProp(source, 'template');
  if (!className || !template || !NG_CONTENT.test(template)) {
    throw new Error(
      `hydration twins: ${file} does not look like a projecting component. Update the list in generate-hydration-twins.mjs.`
    );
  }
  NG_CONTENT.lastIndex = 0;

  // Carry over the imports the component declares, so the twin template compiles the same way.
  const importsSource = getDecoratorProp(source, 'imports') || '[CommonModule]';
  const names = [...importsSource.matchAll(/\b[A-Z]\w*/g)]
    .map((m) => m[0])
    .filter((n) => n !== 'CommonModule');
  const importLines = names.map((name) => {
    const found = new RegExp(
      `import\\s+(?:${name}|\\{[^}]*\\b${name}\\b[^}]*\\})\\s+from\\s+["']([^"']+)["']`
    ).exec(source);
    if (!found)
      throw new Error(
        `hydration twins: cannot find the import of ${name} in ${file}`
      );
    const target = toRelativeImport(
      TWINS_FILE,
      path.join(path.dirname(fullPath), found[1])
    );
    return /import\s+\{/.test(found[0])
      ? `import { ${name} } from '${target}';`
      : `import ${name} from '${target}';`;
  });

  return {
    className,
    file,
    template: template.replace(NG_CONTENT, OUTLET),
    styles: getDecoratorProp(source, 'styles'),
    imports: importsSource,
    importLines,
  };
};

const twinClass = ({ baseName, twinName, template, styles, imports }) => `
@Component({
  selector: '${twinName.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}',
  standalone: true,
  imports: ${imports},
  template: ${template},${styles ? `\n  styles: ${styles},` : ''}
})
export class ${twinName} extends ${baseName} {
  builderChildren = input<TemplateRef<any>>();
}
`;

export const generateHydrationTwins = ({ htmlElements, voidElements }) => {
  const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const imports = [
    `import { CommonModule } from '@angular/common';`,
    `import { Component, input, type TemplateRef } from '@angular/core';`,
    `import * as DynamicTags from './dynamic-renderer/dynamic-renderer';`,
  ];
  let code = '';
  const entries = [];

  PROJECTING_COMPONENTS.forEach((file, index) => {
    const component = readComponent(file);
    const baseName = `Base${index}`;
    const twinName = `${component.className}Twin`;
    imports.push(
      `import ${baseName} from '${toRelativeImport(TWINS_FILE, `${SRC}/${file}`)}';`,
      ...component.importLines
    );
    code += twinClass({ ...component, baseName, twinName });
    entries.push(`[${baseName}, ${twinName}]`);
  });

  // `Tag` components render string tags, e.g. a block with `tagName: 'a'`. Void tags have no children,
  // but still take the input so that every twin is used the same way.
  htmlElements.forEach((tag) => {
    const name = `Dynamic${capitalize(tag)}`;
    const twinName = `${name}TagTwin`;
    const listener = `(click)="actionAttributes()?.onClick && actionAttributes().onClick($event)"`;
    const template = voidElements.includes(tag)
      ? `\`<${tag} #v ${listener} />\``
      : `\`<${tag} #v ${listener}>${OUTLET}</${tag}>\``;
    code += twinClass({
      baseName: `DynamicTags.${name}`,
      twinName,
      template,
      styles: `[':host { display: contents; }']`,
      imports: '[CommonModule]',
    });
    entries.push(
      `[DynamicTags.${name}, ${twinName}]`,
      `['${tag}', ${twinName}]`
    );
  });

  fs.writeFileSync(
    TWINS_FILE,
    `${imports.join('\n')}\n${code}
/** Wrapper component or string tag to its twin. Only \`provideBuilderHydration()\` imports this file. */
export const createHydrationTwins = () =>
  new Map<any, any>([
    ${entries.join(',\n    ')},
  ]);
`
  );
  console.log('Hydration twins generated successfully!');
};
