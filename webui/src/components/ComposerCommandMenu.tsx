/*
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 Wolfgang Brangl <https://ontheia.ai>
 *
 * This file is part of Ontheia.
 *
 * Ontheia is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * Ontheia is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with Ontheia.  If not, see <https://www.gnu.org/licenses/>.
 *
 * For commercial licensing inquiries, please see LICENSE-COMMERCIAL.md
 * or contact https://ontheia.ai
 */

import { useEffect } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { ComposerCommandMatchable } from '@/lib/composer-commands';

export interface ComposerCommand extends ComposerCommandMatchable {
  label: string;
  description: string;
  icon: LucideIcon;
}

/** One line of the menu: a command, or a template in the template mode. */
export interface ComposerMenuItem {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

export const COMPOSER_COMMAND_MENU_ID = 'composer-command-menu';

export const composerCommandOptionId = (id: string) => `composer-command-${id}`;

interface ComposerCommandMenuProps {
  items: ComposerMenuItem[];
  activeIndex: number;
  onSelect: (index: number) => void;
  onHover: (index: number) => void;
  /** Shown instead of the list when there are no items. */
  emptyText?: string;
}

/**
 * The list above the composer. Focus stays in the textarea, which steers the
 * list through aria-activedescendant; a mouse down here must not take focus
 * away from it, or the next key would land nowhere.
 */
export function ComposerCommandMenu({ items, activeIndex, onSelect, onHover, emptyText }: ComposerCommandMenuProps) {
  // Arrow keys move the highlight beyond the visible part of a long list.
  const activeId = items[activeIndex]?.id;
  useEffect(() => {
    if (activeId) document.getElementById(composerCommandOptionId(activeId))?.scrollIntoView({ block: 'nearest' });
  }, [activeId]);
  if (items.length === 0) {
    return (
      <div id={COMPOSER_COMMAND_MENU_ID} className="composer-command-menu composer-command-empty" role="status">
        {emptyText}
      </div>
    );
  }
  return (
    <ul id={COMPOSER_COMMAND_MENU_ID} role="listbox" className="composer-command-menu">
      {items.map((item, index) => {
        const Icon = item.icon;
        return (
          <li
            key={item.id}
            id={composerCommandOptionId(item.id)}
            role="option"
            aria-selected={index === activeIndex}
            className={`composer-command-item${index === activeIndex ? ' is-active' : ''}`}
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => onHover(index)}
            onClick={() => onSelect(index)}
          >
            <Icon className="composer-command-icon" width={16} height={16} aria-hidden="true" />
            <span className="composer-command-text">
              <span className="composer-command-label">{item.title}</span>
              <span className="composer-command-description">{item.description}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
