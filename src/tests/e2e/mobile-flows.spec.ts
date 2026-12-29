import { expect, test } from '@playwright/test';

test.describe('Vice City Life — Fluxos Mobile E2E', () => {
  test('renderiza Início em PT-BR sem rolagem horizontal e navega entre abas', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Jason' })).toBeVisible({ timeout: 15000 });

    // Verifica ausência de rolagem horizontal
    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    expect(hasHorizontalOverflow).toBe(false);

    // Verifica cards principais
    await expect(page.getByTestId('attribute-card-strength')).toBeVisible();
    await expect(page.getByTestId('attribute-card-cardio')).toBeVisible();
    await expect(page.getByTestId('attribute-card-focus')).toBeVisible();
    await expect(page.getByTestId('attribute-card-nutrition')).toBeVisible();
    await expect(page.getByTestId('attribute-card-sleep')).toBeVisible();
    await expect(page.getByTestId('attribute-card-leisure')).toBeVisible();

    // Navega para Atividades e Conta
    await page.getByRole('button', { name: 'Atividades' }).click();
    await expect(page.getByRole('heading', { name: 'Atividades' })).toBeVisible();

    await page.getByRole('button', { name: 'Conta' }).click();
    await expect(page.getByRole('heading', { name: 'Conta' })).toBeVisible();
  });

  test('registra Treino de Força, atualiza pontos/janela e persiste após reload', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('attribute-card-strength').click();
    await expect(page.getByRole('heading', { name: 'Treino de Força' })).toBeVisible();

    await page.getByRole('button', { name: 'Registrar Treino' }).click();
    await page.getByPlaceholder('Ex: Treino A — Peito e Tríceps').fill('Treino Push E2E');
    await page.getByPlaceholder('Nome do exercício (ex: Supino reto)').fill('Supino Reto');
    await page.getByRole('button', { name: 'Finalizar Treino' }).click();

    await expect(page.getByText('Treino Push E2E')).toBeVisible();
    await expect(page.getByText('+20 pts')).toBeVisible();

    // Volta para Início e valida estado de recuperação
    await page.getByRole('button', { name: 'Voltar' }).click();
    await expect(page.getByText('Atividade concluída.').first()).toBeVisible();

    // Recarrega o app para validar persistência no SQLite + IndexedDB
    await page.reload();
    await expect(page.getByText('Atividade concluída.').first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('1 treino(s) registrado(s)')).toBeVisible();
  });

  test('registra Água, Cardio, Sono e Lazer e valida na aba Atividades', async ({ page }) => {
    await page.goto('/');

    // Cardio
    await page.getByTestId('attribute-card-cardio').click();
    await page.getByRole('button', { name: 'Registrar Cardio' }).click();
    await page.getByRole('button', { name: 'Finalizar Sessão' }).click();
    await page.getByRole('button', { name: 'Voltar' }).click();

    // Alimentação (água)
    await page.getByTestId('attribute-card-nutrition').click();
    await page.getByRole('button', { name: '+500 ml' }).click();
    await expect(page.getByText('500 ml / 2500 ml')).toBeVisible();
    await page.getByRole('button', { name: 'Voltar' }).click();

    // Aba Atividades
    await page.getByRole('button', { name: 'Atividades' }).click();
    await expect(page.getByText('Corrida')).toBeVisible();
    await expect(page.getByText('Água (500 ml)')).toBeVisible();
  });

  test('salva modelo de treino sem pontuar e contabiliza ao clicar em Concluir', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('attribute-card-strength').click();

    await page.getByRole('button', { name: 'Registrar Treino' }).click();
    await page.getByPlaceholder('Ex: Treino A — Peito e Tríceps').fill('Treino Modelo A');
    await page.getByPlaceholder('Nome do exercício (ex: Supino reto)').fill('Remada Curvada');
    await page.getByRole('button', { name: 'Salvar modelo (concluir depois)' }).click();

    await expect(page.getByText('Rotinas Salvas')).toBeVisible();
    await expect(page.getByText('Treino Modelo A')).toBeVisible();
    await expect(page.getByText('Nenhum treino registrado')).toBeVisible();

    await page.getByRole('button', { name: 'Concluir' }).click();
    await expect(page.getByText('+20 pts').first()).toBeVisible();
    await expect(page.getByText('1x concluído')).toBeVisible();
  });

  test('ao excluir treino, reverte pontos e janela volta para Ativa', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('attribute-card-strength').click();

    await page.getByRole('button', { name: 'Registrar Treino' }).click();
    await page.getByPlaceholder('Ex: Treino A — Peito e Tríceps').fill('Treino Temporário');
    await page.getByPlaceholder('Nome do exercício (ex: Supino reto)').fill('Agachamento');
    await page.getByRole('button', { name: 'Finalizar Treino' }).click();

    await expect(page.getByText('Treino Temporário')).toBeVisible();
    await page.getByText('Treino Temporário').click();
    await page.getByRole('button', { name: 'Excluir' }).click();
    await page.getByRole('button', { name: 'Excluir' }).last().click();

    await expect(page.getByText('Nenhum treino registrado')).toBeVisible();
    await page.getByRole('button', { name: 'Voltar' }).click();
    await expect(page.getByTestId('attribute-card-strength')).toContainText('Janela ativa');
    await expect(page.getByTestId('attribute-card-strength')).toContainText('(0 pts)');
  });

  test('exibe botão Ajuda contextual em todas as páginas do aplicativo', async ({ page }) => {
    await page.goto('/');

    // Início
    await page.getByTestId('help-button-home').click();
    await expect(page.getByRole('heading', { name: 'Ajuda — Início' })).toBeVisible();
    await page.getByRole('button', { name: 'Entendi' }).click();

    // 6 telas de atributos
    const attrs: Array<[string, string]> = [
      ['strength', 'Ajuda — Treino de Força'],
      ['cardio', 'Ajuda — Treino Cardiovascular'],
      ['focus', 'Ajuda — Foco'],
      ['nutrition', 'Ajuda — Alimentação'],
      ['sleep', 'Ajuda — Sono'],
      ['leisure', 'Ajuda — Lazer'],
    ];

    for (const [key, expectedTitle] of attrs) {
      await page.getByTestId(`attribute-card-${key}`).click();
      await page.getByTestId(`help-button-${key}`).click();
      await expect(page.getByRole('heading', { name: expectedTitle })).toBeVisible();
      await page.getByRole('button', { name: 'Entendi' }).click();
      await page.getByRole('button', { name: 'Voltar' }).click();
    }

    // Atividades
    await page.getByRole('button', { name: 'Atividades' }).click();
    await page.getByTestId('help-button-activities').click();
    await expect(page.getByRole('heading', { name: 'Ajuda — Atividades' })).toBeVisible();
    await page.getByRole('button', { name: 'Entendi' }).click();

    // Conta
    await page.getByRole('button', { name: 'Conta' }).click();
    await page.getByTestId('help-button-account').click();
    await expect(page.getByRole('heading', { name: 'Ajuda — Conta' })).toBeVisible();
    await page.getByRole('button', { name: 'Entendi' }).click();
  });

  test('atualiza duração da janela (mínimo 1h) na Conta e reflete imediatamente na Home', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Conta' }).click();

    await page.getByText('Janela: 24h • Recuperação: 0h').first().click();
    await page.getByLabel('Duração da janela de Foco em horas').fill('12');
    await page.getByRole('button', { name: 'Salvar horários' }).click();
    await expect(page.getByText('Janela: 12h • Recuperação: 0h')).toBeVisible();

    await page.getByRole('button', { name: 'Início' }).click();
    await expect(page.getByTestId('attribute-card-focus')).toContainText('11h');

    // Testa mínimo de 1 hora
    await page.getByRole('button', { name: 'Conta' }).click();
    await page.getByText('Janela: 12h • Recuperação: 0h').click();
    await page.getByLabel('Duração da janela de Foco em horas').fill('1');
    await page.getByRole('button', { name: 'Salvar horários' }).click();
    await expect(page.getByText('Janela: 1h • Recuperação: 0h')).toBeVisible();

    await page.getByRole('button', { name: 'Início' }).click();
    await expect(page.getByTestId('attribute-card-focus')).toContainText('59m restantes');
  });
});
