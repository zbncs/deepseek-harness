/** 构建配置：复用共享的客户端打包器，并以 Host 入口作为类型产物入口。 */
import { clientBundle } from '../tsdown.client.ts'

export default clientBundle(import.meta.dirname, ['lib/types/index.js'])
