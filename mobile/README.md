# Touvie Mobile (Capacitor Android)

Projeto **isolado** para empacotar o Touvie em um APK Android nativo usando `server.url` (mantendo Next.js `15.5.15`, Server Actions, rotas de API e cookies Supabase funcionando sem `output: 'export'`).

## Plugins incluídos

- `@capacitor/app` (ciclo de vida e botão voltar do Android)
- `@capacitor/splash-screen` (fundo `#08112e`, sem spinner)
- `@capacitor/status-bar` (barra escura `#08112e`)
- `@capacitor/local-notifications` (pronto para lembretes locais offline)

> Firebase/FCM (push remoto) fica para a Fase 2.

## Requisitos para gerar o APK

O projeto gerado pelo Capacitor 7 (`android/variables.gradle` e `android/gradle/wrapper/gradle-wrapper.properties`) exige:

- **JDK 21** (`JAVA_HOME` apontando para JDK 21)
- **Android SDK** (`ANDROID_HOME` ou `android/local.properties` com `sdk.dir=...`):
  - `platforms;android-35` (`compileSdkVersion = 35`, `targetSdkVersion = 35`)
  - `build-tools;35.0.0`
- Gradle Wrapper incluído: `8.11.1` (AGP `8.7.2`)

## Gerar o APK debug

```bash
cd /home/vile/Projetos/Touvie/mobile
npx cap sync android
cd android
./gradlew assembleDebug
```

Saída esperada:

```
android/app/build/outputs/apk/debug/app-debug.apk
```

## Trocar a URL do servidor (domínio final)

1. Atualize `server.url` em `capacitor.config.ts` (hoje: `https://pop-os.tail8f74d3.ts.net:8443`).
2. Atualize também o `target` e o texto de dica em `www/index.html` (tela de fallback offline).
3. Rode `npx cap sync android` e gere um novo APK.

## Permissões

- `android.permission.INTERNET`
- `android.permission.POST_NOTIFICATIONS` (Android 13+)
- O plugin `@capacitor/local-notifications` já adiciona automaticamente `RECEIVE_BOOT_COMPLETED` e `WAKE_LOCK` via merge de manifest.
- Caso precise de lembretes com precisão de segundo no Android 12+, avalie adicionar `android.permission.SCHEDULE_EXACT_ALARM` manualmente no `AndroidManifest.xml`.
