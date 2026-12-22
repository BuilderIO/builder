import { CommonModule } from '@angular/common';
// fails because type imports cannot be injected
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import {
  Component,
  ElementRef,
  Renderer2,
  input,
  viewChild,
} from '@angular/core';

@Component({
  selector: 'dynamic-div, DynamicDiv',
  template: `
    <div
      #v
      (click)="
        onClick() && onClick()($event);
        actionAttributes()?.onClick && actionAttributes().onClick($event)
      "
      (mouseenter)="onMouseEnter() && onMouseEnter()($event)"
    >
      <ng-content></ng-content>
    </div>
  `,
  standalone: true,
  imports: [CommonModule],
  styles: [
    ':host { display: contents; }',
    '.this-blocks-wrapper { display: flex; flex-direction: column; align-items: stretch; }',
  ],
})
export default class DynamicDiv {
  attributes = input<any>(undefined);
  actionAttributes = input<any>(undefined);
  BlockWrapperProps = input<any>(undefined);
  builderPath = input<any>(undefined, { alias: 'builder-path' });
  builderParentId = input<any>(undefined, { alias: 'builder-parent-id' });
  BlocksWrapperProps = input<any>(undefined);
  contentWrapperProps = input<any>(undefined);
  builderModel = input<any>(undefined, { alias: 'builder-model' });
  builderContentId = input<any>(undefined, { alias: 'builder-content-id' });
  ref = input<any>(undefined);
  classProp = input<any>(undefined, { alias: 'class' });
  style = input<any>(undefined);
  showContentProps = input<any>(undefined);
  onClick = input<any>(undefined);
  onMouseEnter = input<any>(undefined);
  onKeyPress = input<any>(undefined);
  hidden = input<any>(undefined);
  ariaHidden = input<any>(undefined, { alias: 'aria-hidden' });
  className = input<any>(undefined);

  v = viewChild<ElementRef>('v');

  private _listenerFns = new Map<string, () => void>();

  constructor(private renderer: Renderer2) {}

  ngAfterViewInit() {
    const el = this.v()?.nativeElement;
    if (!el) {
      return;
    }
    this.setAttributes(el, this.attributes());
    this.setAttributes(el, this.actionAttributes(), undefined, true);
    this.setAttributes(el, this.showContentProps());
    this.setAttribute(
      el,
      'class',
      [this.classProp() ?? '', this.className() ?? ''].join(' ').trim()
    );
    this.handleStyleProp(el, this.style());
    this.setAttribute(el, 'builder-parent-id', this.builderParentId());
    this.setAttribute(el, 'builder-path', this.builderPath());
    this.setAttribute(el, 'builder-model', this.builderModel());
    this.setAttribute(el, 'builder-content-id', this.builderContentId());
    if (this.ownsHidden()) {
      this.setAttribute(el, 'hidden', this.hidden());
      this.setAttribute(el, 'aria-hidden', this.ariaHidden());
    }
  }

  ngOnChanges(changes) {
    const el = this.v()?.nativeElement;
    if (!el) {
      return;
    }

    if (Object.keys(changes).length === 0) {
      return;
    }

    if (
      changes.attributes &&
      JSON.stringify(changes.attributes.currentValue) !==
        JSON.stringify(changes.attributes.previousValue)
    ) {
      this.setAttributes(
        el,
        this.attributes(),
        changes.attributes.currentValue
      );
    }
    if (
      changes.actionAttributes &&
      Object.keys(changes.actionAttributes.currentValue).length > 0
    ) {
      this.setAttributes(
        el,
        this.actionAttributes(),
        changes.actionAttributes.currentValue,
        true
      );
    }
    if (changes.showContentProps) {
      this.setAttributes(
        el,
        this.showContentProps(),
        changes.showContentProps.currentValue
      );
    }
    if (changes.classProp || changes.className) {
      this.setAttribute(
        el,
        'class',
        [this.classProp() ?? '', this.className() ?? ''].join(' ').trim()
      );
    }
    if (changes.style) this.handleStyleProp(el, this.style());
    if (changes.builderParentId)
      this.setAttribute(el, 'builder-parent-id', this.builderParentId());
    if (changes.builderPath)
      this.setAttribute(el, 'builder-path', this.builderPath());
    if (changes.builderModel)
      this.setAttribute(el, 'builder-model', this.builderModel());
    if (changes.builderContentId)
      this.setAttribute(el, 'builder-content-id', this.builderContentId());
    if (changes.hidden && this.ownsHidden())
      this.setAttribute(el, 'hidden', this.hidden());
    if (changes.ariaHidden && this.ownsHidden())
      this.setAttribute(el, 'aria-hidden', this.ariaHidden());
  }

  // In the browser a Content wrapper is only `hidden` when hydrating A/B variants, where the
  // server and the inline script already decided. Re-applying it would hide the winner.
  private ownsHidden() {
    return typeof window === 'undefined' || !this.builderContentId();
  }

  // `skipClick`: the template listens to `click` itself, so Angular can replay early clicks.
  private setAttributes(
    el: any,
    value: any,
    changes?: any,
    skipClick?: boolean
  ) {
    if (!el) return;

    const target = changes ? changes : value;

    if (!target) return;

    Object.keys(target).forEach((key) => {
      if (skipClick && key === 'onClick') return;
      if (key.startsWith('on')) {
        if (this._listenerFns.has(key)) {
          this._listenerFns.get(key)!();
        }
        this._listenerFns.set(
          key,
          this.renderer.listen(
            el,
            key.replace('on', '').toLowerCase(),
            target[key]
          )
        );
      } else if (target[key] == null) {
        this.renderer.removeAttribute(el, key);
      } else {
        this.renderer.setAttribute(el, key, target[key]);
      }
    });
  }

  private setAttribute(el: HTMLElement, key: string, value: any) {
    if (value) {
      this.renderer.setAttribute(el, key, value);
    }
  }

  private handleStyleProp(el: HTMLElement, style: any) {
    if (!style) return;
    if (typeof style === 'object') {
      Object.entries(style).forEach(([key, value]) => {
        this.renderer.setStyle(el, key, value);
      });
    } else {
      this.renderer.setAttribute(el, 'style', style);
    }
  }

  ngOnDestroy() {
    this._listenerFns.forEach((fn) => fn());
  }
}
