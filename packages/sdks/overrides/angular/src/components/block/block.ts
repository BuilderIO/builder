/**
 * Angular override of `src/components/block/block.lite.tsx`.
 *
 * Angular gives every component a host element, so the generated Block renders its wrapper as
 * `<block-wrapper><dynamic-renderer><dynamic-div><div class="builder-block">`. When the wrapper is a
 * `DynamicDiv` (no custom `tagName` or link), this renders the `<div>` directly and applies the block's
 * attributes and actions with `BlockWrapperAttributes`. Other wrappers still go through `BlockWrapper`.
 *
 * Keep in sync with: block.lite.tsx and block-wrapper.lite.tsx (the attribute and action bindings).
 */
import { CommonModule } from '@angular/common';
import type {
  AfterViewInit,
  InputSignal,
  OnChanges,
  OnDestroy,
  SimpleChanges,
} from '@angular/core';
// fails because type imports cannot be injected
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import {
  Component,
  computed,
  Directive,
  ElementRef,
  input,
  Renderer2,
} from '@angular/core';
import Text from '../../blocks/text/index';
import { TARGET } from '../../constants/target';
import type {
  BuilderContextInterface,
  RegisteredComponents,
} from '../../context/types';
import { getBlockActions } from '../../functions/get-block-actions';
import { getBlockComponentOptions } from '../../functions/get-block-component-options';
import { getBlockProperties } from '../../functions/get-block-properties';
import { getProcessedBlock } from '../../functions/get-processed-block';
import type { BuilderBlock } from '../../types/builder-block';
import DynamicDiv from '../dynamic-div';
import { bindAnimations } from './animator';
import {
  generateKey,
  getComponent,
  getRepeatItemData,
  hasTextComponent,
  provideBuilderBlock,
  provideBuilderContext,
  provideLinkComponent,
  provideRegisteredComponents,
} from './block.helpers';
import BlockWrapper from './components/block-wrapper';
import ComponentRef from './components/component-ref/component-ref';
import type { ComponentProps } from './components/component-ref/component-ref.helpers';
import RepeatedBlock from './components/repeated-block';
import StyleWrapper from './components/style-wrapper';

export type BlockProps = {
  block: BuilderBlock;
  context: BuilderContextInterface;
  registeredComponents: RegisteredComponents;
  linkComponent: any;
};

/**
 * Mirrors how `DynamicDiv` applies the `attributes` and `actionAttributes` that `BlockWrapper` passes to it.
 */
@Directive({
  selector: '[builderBlockAttributes]',
  standalone: true,
})
export class BlockWrapperAttributes implements OnChanges, OnDestroy {
  builderBlockAttributes = input<Record<string, any>>();
  builderBlockActions = input<Record<string, any>>();

  private _listenerFns = new Map<string, () => void>();

  constructor(
    private elementRef: ElementRef<HTMLElement>,
    private renderer: Renderer2
  ) {}

  ngOnChanges(changes: SimpleChanges) {
    const attributes = changes['builderBlockAttributes'];
    if (
      attributes &&
      JSON.stringify(attributes.currentValue) !==
        JSON.stringify(attributes.previousValue)
    ) {
      this.setAttributes(attributes.currentValue);
    }

    const actions = changes['builderBlockActions'];
    if (actions?.currentValue && Object.keys(actions.currentValue).length > 0) {
      this.setAttributes(actions.currentValue);
    }
  }

  private setAttributes(target: Record<string, any> | undefined) {
    if (!target) return;
    const el = this.elementRef.nativeElement;

    Object.keys(target).forEach((key) => {
      if (key.startsWith('on')) {
        this._listenerFns.get(key)?.();
        this._listenerFns.set(
          key,
          this.renderer.listen(
            el,
            key.replace('on', '').toLowerCase(),
            target[key]
          )
        );
      } else {
        this.renderer.setAttribute(el, key, target[key] ?? '');
      }
    });
  }

  ngOnDestroy() {
    this._listenerFns.forEach((fn) => fn());
  }
}

@Component({
  selector: 'block',
  standalone: true,
  imports: [
    BlockWrapperAttributes,
    CommonModule,
    StyleWrapper,
    RepeatedBlock,
    ComponentRef,
    BlockWrapper,
    Block,
  ],
  template: `@if (canShowBlock()) {
    <style-wrapper
      [block]="processedBlock()"
      [context]="context()"
      [id]="block().id"
    ></style-wrapper>
    @if (!blockComponent()?.noWrap) {
      @if (!repeatItem()) {
        @if (Tag() === DynamicDiv) {
          <div
            [builderBlockAttributes]="
              getBlockProperties({
                block: processedBlock(),
                context: context()
              })
            "
            [builderBlockActions]="
              getBlockActions({
                block: processedBlock(),
                rootState: context().rootState,
                rootSetState: context().rootSetState,
                localState: context().localState,
                context: context().context,
                stripPrefix: true,
                trackingContext: {
                  apiKey: context().apiKey,
                  canTrack: context().canTrack ?? true,
                  contentId: context().content?.id,
                  variationId: context().content?.testVariationId
                }
              })
            "
          >
            <component-ref
              [componentRef]="componentRefProps().componentRef"
              [componentOptions]="componentRefProps().componentOptions"
              [blockChildren]="componentRefProps().blockChildren"
              [context]="componentRefProps().context"
              [registeredComponents]="componentRefProps().registeredComponents"
              [linkComponent]="componentRefProps().linkComponent"
              [builderBlock]="componentRefProps().builderBlock"
              [includeBlockProps]="componentRefProps().includeBlockProps"
              [isInteractive]="componentRefProps().isInteractive"
            ></component-ref>

            @for (
              child of childrenWithoutParentComponent();
              track trackByChild0(i, child);
              let i = $index
            ) {
              <block
                [block]="child"
                [registeredComponents]="registeredComponents()"
                [linkComponent]="linkComponent()"
                [context]="context()"
              ></block>
            }
          </div>
        } @else {
          <block-wrapper
            [Wrapper]="Tag()"
            [block]="processedBlock()"
            [context]="context()"
            ><component-ref
              [componentRef]="componentRefProps().componentRef"
              [componentOptions]="componentRefProps().componentOptions"
              [blockChildren]="componentRefProps().blockChildren"
              [context]="componentRefProps().context"
              [registeredComponents]="componentRefProps().registeredComponents"
              [linkComponent]="componentRefProps().linkComponent"
              [builderBlock]="componentRefProps().builderBlock"
              [includeBlockProps]="componentRefProps().includeBlockProps"
              [isInteractive]="componentRefProps().isInteractive"
            ></component-ref>

            @for (
              child of childrenWithoutParentComponent();
              track trackByChild0(i, child);
              let i = $index
            ) {
              <block
                [block]="child"
                [registeredComponents]="registeredComponents()"
                [linkComponent]="linkComponent()"
                [context]="context()"
              ></block>
            }
          </block-wrapper>
        }
      } @else {
        @for (
          data of repeatItem();
          track trackByData1(index, data);
          let index = $index
        ) {
          <repeated-block
            [repeatContext]="data.context"
            [block]="data.block"
            [registeredComponents]="registeredComponents()"
            [linkComponent]="linkComponent()"
          ></repeated-block>
        }
      }
    } @else {
      @if (!repeatItem()) {
        <component-ref
          [componentRef]="componentRefProps().componentRef"
          [componentOptions]="componentRefProps().componentOptions"
          [blockChildren]="componentRefProps().blockChildren"
          [context]="componentRefProps().context"
          [registeredComponents]="componentRefProps().registeredComponents"
          [linkComponent]="componentRefProps().linkComponent"
          [builderBlock]="componentRefProps().builderBlock"
          [includeBlockProps]="componentRefProps().includeBlockProps"
          [isInteractive]="componentRefProps().isInteractive"
        ></component-ref>
      } @else {
        @for (
          data of repeatItem();
          track trackByData2(index, data);
          let index = $index
        ) {
          <repeated-block
            [repeatContext]="data.context"
            [block]="data.block"
            [registeredComponents]="registeredComponents()"
            [linkComponent]="linkComponent()"
          ></repeated-block>
        }
      }
    }
  } `,
  styles: `
    :host {
      display: contents;
    }
  `,
})
export default class Block implements AfterViewInit {
  protected readonly DynamicDiv = DynamicDiv;
  protected readonly getBlockProperties = getBlockProperties;
  protected readonly getBlockActions = getBlockActions;
  protected readonly generateKey = generateKey;

  block: InputSignal<BlockProps['block']> = input<BlockProps['block']>();
  context: InputSignal<BlockProps['context']> = input<BlockProps['context']>();
  registeredComponents: InputSignal<BlockProps['registeredComponents']> =
    input<BlockProps['registeredComponents']>();
  linkComponent: InputSignal<BlockProps['linkComponent']> =
    input<BlockProps['linkComponent']>();

  repeatItem = computed(() => {
    return getRepeatItemData({
      block: this.block(),
      context: this.context(),
    });
  });
  processedBlock = computed(() => {
    const blockToUse = this.block().repeat?.collection
      ? this.block()
      : getProcessedBlock({
          block: this.block(),
          localState: this.context().localState,
          rootState: this.context().rootState,
          rootSetState: this.context().rootSetState,
          context: this.context().context,
        });
    return blockToUse;
  });
  blockComponent = computed(() => {
    return getComponent({
      block: this.processedBlock(),
      registeredComponents: this.registeredComponents(),
      model: this.context().model,
    });
  });
  Tag = computed(() => {
    const shouldUseLink =
      this.block().tagName === 'a' ||
      this.processedBlock().properties?.href ||
      this.processedBlock().href;
    if (shouldUseLink) {
      return this.linkComponent() || 'a';
    }

    // Text renders a div, which makes a paragraph wrapper auto-close before hydration.
    const shouldUseDiv =
      this.block().tagName === 'p' &&
      this.registeredComponents().Text?.component === Text &&
      hasTextComponent(this.processedBlock());
    return shouldUseDiv ? DynamicDiv : this.block().tagName || DynamicDiv;
  });
  canShowBlock = computed(() => {
    if (this.block().repeat?.collection) {
      if (this.repeatItem()?.length) return true;
      return false;
    }
    const shouldHide =
      'hide' in this.processedBlock() ? this.processedBlock().hide : false;
    const shouldShow =
      'show' in this.processedBlock() ? this.processedBlock().show : true;
    return shouldShow && !shouldHide;
  });
  childrenWithoutParentComponent = computed(() => {
    /**
     * When there is no `componentRef`, there might still be children that need to be rendered. In this case,
     * we render them outside of `componentRef`.
     * NOTE: We make sure not to render this if `repeatItemData` is non-null, because that means we are rendering an array of
     * blocks, and the children will be repeated within those blocks.
     */
    const shouldRenderChildrenOutsideRef =
      !this.blockComponent()?.component && !this.repeatItem();
    return shouldRenderChildrenOutsideRef
      ? this.processedBlock().children ?? []
      : [];
  });
  componentRefProps = computed(() => {
    const componentRefProps: ComponentProps = {
      blockChildren:
        this.blockComponent()?.name === 'Builder:Accordion' &&
        this.processedBlock().component?.options?.useChildrenForItems
          ? []
          : this.processedBlock().children ?? [],
      componentRef: this.blockComponent()?.component,
      componentOptions: {
        ...getBlockComponentOptions(this.processedBlock(), this.context()),
        ...provideBuilderBlock(this.blockComponent(), this.processedBlock()),
        ...provideBuilderContext(this.blockComponent(), this.context()),
        ...provideLinkComponent(this.blockComponent(), this.linkComponent()),
        ...provideRegisteredComponents(
          this.blockComponent(),
          this.registeredComponents(),
          this.context().model
        ),
      },
      context: this.context(),
      linkComponent: this.linkComponent(),
      registeredComponents: this.registeredComponents(),
      builderBlock: this.processedBlock(),
      includeBlockProps: this.blockComponent()?.noWrap === true,
      isInteractive: !(this.blockComponent()?.isRSC && TARGET === 'rsc'),
    };
    return componentRefProps;
  });
  trackByChild0(_: number, child: any) {
    return child.id;
  }
  trackByData1(index: number, _data: any) {
    return generateKey(index);
  }
  trackByData2(index: number, _data: any) {
    return generateKey(index);
  }

  ngAfterViewInit() {
    if (typeof window !== 'undefined') {
      const blockId = this.processedBlock().id;
      const animations = this.processedBlock().animations;
      if (animations && blockId) {
        // in Angular, the DynamicDiv sets attributes (builder-id) on the element late (ngAfterViewInit)
        // so we need to wait for them to be attached to the DOM before calling this else we'll not find the element
        requestAnimationFrame(() => {
          bindAnimations(
            animations.map((animation) => ({
              ...animation,
              elementId: blockId,
            }))
          );
        });
      }
    }
  }
}
