import { describe, expect, it } from 'vitest';
import { isFieldVisible, validateForm } from './FormRenderer';
import type { FormSchemaDef } from './types';

const schema: FormSchemaDef = {
  sections: [
    {
      title: 'Dados',
      fields: [
        { key: 'motivo', type: 'TEXT', label: 'Motivo', required: true },
        { key: 'tipo', type: 'LIST', label: 'Tipo', options: ['A', 'B'] },
        {
          key: 'detalhe',
          type: 'LONG_TEXT',
          label: 'Detalhe',
          required: true,
          showIf: { field: 'tipo', equals: 'B' },
        },
        { key: 'dias', type: 'NUMBER', label: 'Dias', min: 1, max: 10 },
      ],
    },
  ],
};

describe('FormRenderer — validação no cliente', () => {
  it('só mostra o campo condicional quando a condição se cumpre', () => {
    const detalhe = schema.sections[0].fields[2];
    expect(isFieldVisible(detalhe, { tipo: 'A' })).toBe(false);
    expect(isFieldVisible(detalhe, { tipo: 'B' })).toBe(true);
  });

  it('exige obrigatórios só nos campos visíveis', () => {
    expect(Object.keys(validateForm(schema, {}))).toEqual(['motivo']);
    expect(
      Object.keys(validateForm(schema, { motivo: 'x', tipo: 'B' })),
    ).toEqual(['detalhe']);
  });

  it('valida intervalos numéricos', () => {
    expect(validateForm(schema, { motivo: 'x', dias: 99 }).dias).toMatch(
      /Máximo 10/,
    );
    expect(validateForm(schema, { motivo: 'x', dias: 0 }).dias).toMatch(
      /Mínimo 1/,
    );
    expect(validateForm(schema, { motivo: 'x', dias: 5 })).toEqual({});
  });
});
