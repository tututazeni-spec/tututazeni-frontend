import { describe, expect, test, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MultiCombobox } from './MultiCombobox';

const items = [{ value: 'Material didático', label: 'Material didático' }];

function setup(value: string[] = [], max?: number) {
  const onValueChange = vi.fn();
  const onCreate = vi.fn();
  render(
    <MultiCombobox
      label="Itens"
      items={items}
      value={value}
      onValueChange={onValueChange}
      onCreate={onCreate}
      max={max}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: /^Itens/ }));
  const type = (text: string) =>
    fireEvent.change(screen.getByPlaceholderText('Escreva para filtrar…'), {
      target: { value: text },
    });
  return { onValueChange, onCreate, type };
}

describe('MultiCombobox — escrever à mão', () => {
  test('adiciona texto escrito à mão', () => {
    const { onCreate, type } = setup();
    type('  Lanche ');
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar «Lanche»' }));
    expect(onCreate).toHaveBeenCalledWith('Lanche');
  });

  test('não duplica item existente: Enter marca o que já lá está', () => {
    const { onCreate, onValueChange, type } = setup();
    type('material didatico');
    expect(screen.queryByRole('button', { name: /Adicionar/ })).toBeNull();
    fireEvent.keyDown(screen.getByPlaceholderText('Escreva para filtrar…'), {
      key: 'Enter',
    });
    expect(onCreate).not.toHaveBeenCalled();
    expect(onValueChange).toHaveBeenCalledWith(['Material didático']);
  });

  test('não passa do máximo', () => {
    const { onCreate, onValueChange, type } = setup(['Outro'], 1);
    fireEvent.click(screen.getByRole('checkbox'));
    type('Lanche');
    expect(screen.queryByRole('button', { name: /Adicionar/ })).toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onCreate).not.toHaveBeenCalled();
  });
});
