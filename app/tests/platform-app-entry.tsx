import App from "../src/App";
import { PlatformProvider } from "../src/platform";
export default function TestApp(props: Parameters<typeof App>[0]){ return <PlatformProvider><App {...props}/></PlatformProvider>; }
