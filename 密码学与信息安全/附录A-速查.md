---
title: "附录 A · 速查"
url: "密码学与信息安全/附录A-速查.html"
markmap:
  colorFreezeLevel: 2
  maxWidth: 480
---
# 附录 A · 速查

## 密码学与信息安全 · 附录A

## 要核对的是算法用途、参数条件，还是一次事故的前提？

## 先按用途找算法和接口，再核对参数、条件和原章节。原表、公式、日期和来源完整可见，不把旧简写当作当下认证。

## 读完能判断：按任务直接查表，并回到公式/参数/原章节确认条件。

## Ctrl+F 搜。不要通读。用法：写代码或看方案时卡住 → 搜关键词 → 看到那一行 → 回去继续干活。

## 一、只记一页的话，记这个 <!-- markmap: fold --> <!-- #_1 -->
- 📊 表：场景 ｜ 用这个 ｜ 别用 <!-- markmap: fold -->
  - 对称加密｜用这个：AES-256-GCM / ChaCha20-Poly1305；别用：ECB、CBC 无 MAC、任何裸流密码
  - 口令 → 密钥｜用这个：Argon2id（退路 scrypt / PBKDF2）；别用：MD5、SHA-256 单次、口令直接当密钥
  - 哈希｜用这个：SHA-256 / SHA-3 / BLAKE2；别用：MD5、SHA-1
  - 消息认证｜用这个：HMAC-SHA256；别用：自造的 H(key‖msg)
  - 签名｜用这个：Ed25519；别用：教科书 RSA、教科书 RSA；遗留标准填充方案应单独核查
  - 密钥交换｜用这个：X25519（＋ ML-KEM 混合）；别用：无认证的裸 DH
  - 随机数｜用这个：secrets / os.urandom；别用：random
  - 比较 MAC｜用这个：hmac.compare_digest；别用：==
- 一条压倒一切的原则：用成熟库的高层 API（如 cryptography 的 Fernet / AEAD），不要自己拼装。本教程 24 章的结论几乎都指向这一句。

## 二、「我该翻哪一章」 <!-- markmap: fold --> <!-- #_2 -->
- 📊 表：你的问题 ｜ 去哪 <!-- markmap: fold -->
  - 加密到底保护什么、不保护什么｜去哪：01
  - 为什么不能自己发明密码｜去哪：02
  - 什么叫"绝对安全"、为什么不实用｜去哪：03
  - 随机数为什么这么重要｜去哪：04
  - nonce 能不能重复｜去哪：05
  - AES 内部怎么工作｜去哪：06
  - 该用哪个工作模式｜去哪：07
  - "安全"到底怎么定义｜去哪：08
  - 哈希该选哪个、能防什么｜去哪：09
  - 为什么不能用 H(key‖msg)｜去哪：10
  - 加密了还要不要认证｜去哪：11
  - 怎么证明"某条数据在集合里"｜去哪：12
  - RSA 的数学基础｜去哪：13
  - RSA 怎么用才安全｜去哪：14
  - 双方怎么协商出密钥｜去哪：15
  - 为什么现在都用椭圆曲线｜去哪：16
  - 签名怎么选、k 值为什么致命｜去哪：17
  - 证书和 HTTPS 怎么回事｜去哪：18
  - 密钥该怎么存、怎么轮换｜去哪：19
  - 区块链用了哪些密码学｜去哪：20
  - 怎么证明我知道但不说出来｜去哪：21
  - 加密后还能不能计算｜去哪：22
  - 量子来了怎么办｜去哪：23

## 三、致命错误清单（按出现频率排） <!-- markmap: fold --> <!-- #_3 -->
- 📊 表：# ｜ 错误 ｜ 后果 ｜ 章 <!-- markmap: fold -->
  - 1｜错误：nonce/IV 重复；后果：GCM 直接泄露认证密钥；流密码明文异或；章：05、07
  - 2｜错误：只加密不认证；后果：可被篡改、填充预言攻击；章：11
  - 3｜错误：用 random 生成密钥；后果：可预测，直接被算出来；章：04
  - 4｜错误：口令直接当密钥；后果：暴力破解成本从年降到秒；章：19
  - 5｜错误：H(key‖msg) 当 MAC；后果：长度扩展攻击可伪造；章：10
  - 6｜错误：== 比较 MAC；后果：时序攻击逐字节猜出；章：11、24
  - 7｜错误：ECDSA 的 k 重复/可预测；后果：私钥直接泄露；章：17
  - 8｜错误：教科书 RSA（不填充）；后果：存在性伪造、同态伪造；章：14
  - 9｜错误：认证失败仍输出部分明文；后果：变成解密预言机；章：07、24
  - 10｜错误：证书验证漏检 CA:TRUE / 域名；后果：任意证书可冒充任意站点；章：18
  - 11｜错误：分块加密不认证顺序；后果：可重排、可截断；章：24
  - 12｜错误：同一密钥多用途；后果：上下文混淆，互相打穿；章：17、19

## 四、核心公式与结论 <!-- markmap: fold --> <!-- #_4 -->
- 生日界（碰撞概率） <!-- markmap: fold --> <!-- #_5 -->
  - $$\text{n 位哈希，约 } 2^{n/2} \text{ 次尝试后出现碰撞}$$
  - SHA-256 → 2¹²⁸ ✅
  - 随机 96 位 nonce → 约 2⁴⁸ 条消息后有碰撞风险 （这是常数量级碰撞标尺；实际 GCM 随机 IV 调用限制应远低于此并按标准核算）
- RSA <!-- markmap: fold --> <!-- #rsa -->
  - $$c = m^e \bmod n,\quad m = c^d \bmod n,\quad ed \equiv 1 \pmod{\varphi(n)}$$
  - 注意：必须用 OAEP（加密）/ PSS（签名），教科书版本不安全。
- Diffie–Hellman <!-- markmap: fold --> <!-- #diffiehellman -->
  - $$A = g^a,\; B = g^b \;\Longrightarrow\; \text{共享} = g^{ab}$$
  - 注意：无认证 ⟹ 中间人。必须配签名/证书（第 18 章）。
- ECDSA 的 k 重复 <!-- markmap: fold --> <!-- #ecdsa-k -->
  - $$k = \frac{H_1-H_2}{s_1-s_2},\qquad d = \frac{s_1k - H_1}{r}$$
  - ✅ 用 RFC 6979 确定性 k，或直接用 Ed25519。
- Schnorr / 零知识 <!-- markmap: fold --> <!-- #schnorr -->
  - $$t=g^r,\quad c=H(域\|y\|t\|m)\bmod q,\quad s=r+cx,\quad \text{验证 } g^s \stackrel{?}{=} t\cdot y^c$$
  - 同一个 t 答两个挑战 ⟹ $x=\frac{s_1-s_2}{c_1-c_2}$（知识提取＝私钥泄露，一体两面）
- Mosca 定理（后量子迁移） <!-- markmap: fold --> <!-- #mosca -->
  - $$x（保密年限）+ y（迁移年限）> z（距量子机年数）\;\Longrightarrow\; \text{现在就晚了}$$

## 五、密钥长度对照（2025） <!-- markmap: fold --> <!-- #2025 -->
- 📊 表：经典安全量级 ｜ 对称 ｜ RSA 模数 ｜ 椭圆曲线量级 <!-- markmap: fold -->
  - 约 128 bit｜对称：AES-128；RSA 模数：3072 bit；椭圆曲线量级：P-256 / X25519 等，约 256 bit 参数量级
  - 约 192 bit｜对称：AES-192；RSA 模数：7680 bit；椭圆曲线量级：约 384 bit
  - 约 256 bit｜对称：AES-256；RSA 模数：15360 bit；椭圆曲线量级：约 512 bit 群阶量级，如 P-521
- 后量子类别另看，不与经典位数逐行等同：ML-KEM-512/768/1024 为 NIST 类别 1/3/5，用于密钥封装；ML-DSA-44/65/87 为类别 2/3/5，用于签名。二者功能不同，不能互换。参数选择依协议、目标类别与实现。
- 注意 RSA 那一列增长得多离谱 —— 这就是椭圆曲线取代它的原因。

## 六、量子影响速查 <!-- markmap: fold --> <!-- #_6 -->
- 📊 表：对象 ｜ 理想量子算法的影响 ｜ 核对方向 <!-- markmap: fold -->
  - RSA / DH / ECC｜理想量子算法的影响：足够强的容错量子机可用 Shor 算法攻击相关数学问题；核对方向：迁移到匹配用途的标准后量子机制
  - AES｜理想量子算法的影响：Grover 给出理想密钥搜索的平方根查询复杂度；实现成本仍需分析；核对方向：AES-256 可作为较大安全余量选项，不能说量子攻击完全无影响
  - 哈希｜理想量子算法的影响：原像搜索与碰撞搜索的量子影响不同；核对方向：按用途、输出长度、算法与协议安全证明核查，不能统一写“原样不动”
- 对称加倍长度即可，公钥必须换算法。

## 七、Python 速查 <!-- markmap: fold --> <!-- #python -->
- 💻 代码（python，29 行） <!-- markmap: fold -->
  - ```python
    # ---- 随机 ----
    import secrets
    key = secrets.token_bytes(32)          # ✅  不要用 random

    # ---- 口令 → 密钥 ----
    from argon2.low_level import hash_secret_raw, Type
    k = hash_secret_raw(pwd, salt, time_cost=3, memory_cost=65536,
                        parallelism=4, hash_len=32, type=Type.ID)

    # ---- 认证加密（推荐入口）----
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    aes = AESGCM(key)
    nonce = secrets.token_bytes(12)        # ⭐ 每次都要新的
    ct = aes.encrypt(nonce, plaintext, aad)          # aad 放文件头/上下文
    pt = aes.decrypt(nonce, ct, aad)                 # 失败抛异常 → 整体失败

    # ---- 最省心的对称加密 ----
    from cryptography.fernet import Fernet
    f = Fernet(Fernet.generate_key())      # ⭐ 帮你处理好了模式/nonce/认证

    # ---- 签名 ----
    from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
    sk = Ed25519PrivateKey.generate()
    sig = sk.sign(b"msg")
    sk.public_key().verify(sig, b"msg")

    # ---- 比较 MAC / token ----
    import hmac
    hmac.compare_digest(a, b)              # ✅  绝不要用 ==
    ```

## 八、术语对照 <!-- markmap: fold --> <!-- #_7 -->
- 📊 表：中文 ｜ 英文 ｜ 一句话 <!-- markmap: fold -->
  - 保密性｜英文：Confidentiality；一句话：别人看不到内容
  - 完整性｜英文：Integrity；一句话：内容没被改
  - 认证性｜英文：Authenticity；一句话：确实是他发的
  - 不可否认｜英文：Non-repudiation；一句话：可支持归责；仍需身份绑定、密钥控制与系统证据
  - 前向保密｜英文：Forward Secrecy；一句话：长期密钥泄露也解不了旧流量
  - 随机预言机｜英文：Random Oracle；一句话：把哈希理想化成随机函数的证明模型
  - 归约｜英文：Reduction；一句话：把"破解方案"变成"解决数学难题"
  - 语义安全｜英文：Semantic Security；一句话：不比已有先验与允许泄漏提供更多有效信息，须说明模型
  - 选择密文攻击｜英文：CCA；一句话：可作规定范围的解密查询，挑战密文除外
  - 可延展性｜英文：Malleability；一句话：能在不解密的情况下有意义地改密文
  - 陷门函数｜英文：Trapdoor Function；一句话：正向易、反向难，除非有陷门
  - 认证加密｜英文：AEAD；一句话：同时提供保密+完整+关联数据认证
  - 密钥派生｜英文：KDF；一句话：从口令或主密钥导出工作密钥
  - 信封加密｜英文：Envelope Encryption；一句话：主密钥包裹数据密钥
  - 密码学敏捷性｜英文：Crypto-agility；一句话：能换算法而不用重写系统
  - 知识提取｜英文：Extraction；一句话：从能作答者身上"抠出"秘密
  - 毒废料｜英文：Toxic Waste；一句话：可信设置里必须销毁的随机数

## 九、事故名册（每个都值得记住） <!-- markmap: fold --> <!-- #_8 -->
- 📊 表：事故 ｜ 根因 ｜ 章 <!-- markmap: fold -->
  - PlayStation 3 越狱｜根因：ECDSA 的 k 写成常数；章：17
  - Android 比特币钱包被盗｜根因：SecureRandom 缺陷 → k 重复；章：04、17
  - DigiNotar 破产｜根因：CA 被入侵，签发假 \*.google.com；章：18
  - Flame 恶意软件｜根因：MD5 碰撞伪造微软签名；章：09
  - Heartbleed｜根因：越界读（不是密码学，是内存安全）；章：—
  - KRACK（WPA2）｜根因：重放握手导致 nonce 重用；章：05
  - Debian OpenSSL (2008)｜根因：熵源被误删 → 密钥空间只剩 32768 个；章：04
  - SIKE 被击破｜根因：后量子候选，笔记本一小时破；章：23
  - DAO 重入｜根因：智能合约 bug（不是密码学）；章：20
  - 比特币交易延展性｜根因：签名可延展（非 SUF-CMA）；章：17
- 看这张表最该注意的一点：绝大多数事故的根因，都不是"数学被破解"。是随机数、是 nonce、是少做一次检查、是内存安全、是合约逻辑。这是整本教程最重要的一条结论。
- 回到首页
- 条件与依据 <!-- markmap: fold -->
  - 安全等级表把经典位数与 NIST 后量子类别混排会误导：ML-KEM-512/768/1024 分别为类别 1/3/5；ML-DSA-44/65/87 分别为类别 2/3/5，KEM 与签名不能放在同一替换列。Grover 的平方根是理想查询估计；哈希碰撞与原像的量子影响也不同，不能统一写“基本无影响”。nonce、签名、HKDF 与前向保密的条件请回到对应正文核查。
  - 官方文档；官方文档
