# Guia de Build Mobile — Android e iOS

## Pré-requisitos Gerais
1. Node.js 20+ e npm
2. Instalar dependências e gerar o bundle web:
   ```bash
   npm install
   npm run build
   npx cap sync
   ```

## Android (APK Instalável)
A compilação do APK exige **JDK 17+** e **Android SDK** (via Android Studio ou `commandlinetools`).

1. Sincronize o projeto:
   ```bash
   npx cap sync android
   ```
2. Para gerar o APK de debug via linha de comando (na pasta `android/`):
   ```bash
   cd android
   ./gradlew assembleDebug
   ```
   O APK será gerado em: `android/app/build/outputs/apk/debug/app-debug.apk`.
3. Para gerar APK/AAB de release assinado:
   - Configure a keystore em `android/app/build.gradle` ou use **Build > Generate Signed Bundle / APK** no Android Studio (`npx cap open android`).
4. Para gerar os ícones e splash screens nativos a partir de `resources/icon.svg` e `resources/splash.svg`:
   ```bash
   npx @capacitor/assets generate --android --ios
   ```

## iOS (macOS + Xcode Obrigatórios)
**Importante:** Não é possível compilar projetos iOS nativamente no Windows. A compilação, assinatura e instalação em iPhone exigem um **Mac com Xcode** (ou serviço de build em nuvem com macOS).

1. No Mac, após clonar o repositório:
   ```bash
   npm install
   npm run build
   npx cap sync ios
   ```
2. Instale as dependências CocoaPods (se necessário) e abra no Xcode:
   ```bash
   cd ios/App && pod install && cd ../..
   npx cap open ios
   ```
3. **Simulador vs Dispositivo Físico**:
   - **Simulador**: Selecione um simulador de iPhone no Xcode e clique em Run (`Cmd + R`). Não exige conta Apple paga.
   - **iPhone Físico**: Exige assinatura em *Signing & Capabilities* com uma Apple ID (conta gratuita permite instalação temporária por ~7 dias; conta Apple Developer Program paga permite distribuição Ad-Hoc, TestFlight e App Store).
