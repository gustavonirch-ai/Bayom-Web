# Identidade dos e-mails Bayom

O fluxo de cadastro exibe uma confirmação neutra após resposta HTTP 202, sem exibir código ou permitir pular a verificação.

No painel Supabase do projeto, Authentication > Emails:
- Configure Custom SMTP com um provedor autorizado para o domínio bayom.site. Nome do remetente: Bayom. Endereço sugerido: contato@bayom.site ou no-reply@bayom.site, somente depois de verificar a propriedade do endereço/domínio no provedor.
- Configure SPF/DKIM conforme o provedor; mantenha credenciais fora do Git.
- Em Confirm signup, assunto: Confirme seu e-mail | Bayom. Cole supabase/templates/confirmation.html no corpo HTML. Preserve {{ .ConfirmationURL }}.
- Em URL Configuration, use https://bayom-web-3zu8.vercel.app/entrar como Site URL enquanto o domínio oficial não estiver conectado; depois use https://bayom.site/entrar. Mantenha confirmação de e-mail habilitada.
- Teste cadastro, recebimento, link e login. Em projetos gratuitos, personalização dos templates exige SMTP próprio.
As configurações hospedadas de SMTP/template não foram aplicadas pelo conector: são necessárias credenciais de um remetente verificado e acesso às configurações de Auth.

## Recuperação de senha
No modelo **Reset password**, use o assunto `Código de recuperação | Bayom` e cole `supabase/templates/recovery.html`. Preserve `{{ .Token }}` e não inclua `{{ .ConfirmationURL }}` nesse modelo. O modelo Confirm signup deve continuar usando o link. Configure seis dígitos e expiração adequada no painel Auth; o servidor limita solicitações de recuperação a uma por minuto por e-mail. A rota oficial é `/recuperar-senha`, com redirecionamento de `/esqueci-senha`. Use o código mais recente. Não compartilhe códigos ou senhas. Os modelos no GitHub não alteram o painel hospedado automaticamente.
