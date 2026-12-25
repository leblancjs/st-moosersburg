import type { ReactNode } from 'react';
import { Body, Container, Head, Heading, Html, Img, Preview, Section, Text } from 'react-email';

/* Same look as the game: black pen on white. The yellow is only for "your turn", so not here. */
const font = "'Patrick Hand', 'Comic Sans MS', 'Trebuchet MS', sans-serif";
const p = { fontFamily: font, fontSize: 18, lineHeight: '26px', color: '#111', margin: '0 0 16px' };

function Letter({ origin, preview, title, children }: { origin: string; preview: string; title: string; children: ReactNode }) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: '#dcdcd8', margin: 0, padding: '24px 12px' }}>
        <Container style={{ backgroundColor: '#fff', border: '3px solid #111', maxWidth: 460, padding: '20px 24px 8px' }}>
          <Img src={`${origin}/icon-192.png`} width={96} height={96} alt="A badly drawn moose" style={{ margin: '0 auto' }} />
          <Heading style={{ fontFamily: "Anton, Impact, 'Arial Black', sans-serif", fontSize: 30, lineHeight: '36px', textAlign: 'center', color: '#111', margin: '8px 0 18px' }}>{title}</Heading>
          {children}
        </Container>
      </Body>
    </Html>
  );
}
const Code = ({ code }: { code: string }) => (
  <Section style={{ border: '3px dashed #111', margin: '0 0 18px', textAlign: 'center' }}>
    <Text style={{ fontFamily: 'Menlo, Consolas, monospace', fontSize: 36, lineHeight: '44px', letterSpacing: 8, color: '#111', margin: '12px 0' }}>{code}</Text>
  </Section>
);

export const SignInCode = ({ origin, code }: { origin: string; code: string }) => (
  <Letter origin={origin} preview={`Your code is ${code}`} title="HERE’S YOUR CODE">
    <Text style={p}>Type this in the game. It works for 10 minutes.</Text>
    <Code code={code} />
    <Text style={p}>Didn’t ask for it? Some moose typed the wrong email. Ignore this and nothing happens.</Text>
  </Letter>
);
export const ResetCode = ({ origin, code }: { origin: string; code: string }) => (
  <Letter origin={origin} preview={`Your reset code is ${code}`} title="FORGOT IT AGAIN">
    <Text style={p}>Type this in the game, then pick a new password. It works for 10 minutes.</Text>
    <Code code={code} />
    <Text style={p}>Didn’t ask for it? Ignore this. Your password stays the same.</Text>
  </Letter>
);
export const PasswordChanged = ({ origin }: { origin: string }) => (
  <Letter origin={origin} preview="Your password was changed" title="NEW PASSWORD, WHO DIS">
    <Text style={p}>The password on your St. Moosersburg account was just changed. Your other devices have been signed out.</Text>
    <Text style={p}>Wasn’t you? Open {origin.replace(/^https?:\/\//, '')}, choose “Forgot my password” and take it back.</Text>
  </Letter>
);
