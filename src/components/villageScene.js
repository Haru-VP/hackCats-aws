import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const cream = 0xffedc1
const ink = 0x24334a
const wood = 0x9b502f
const red = 0xe84f38
const mint = 0x24b9aa
const gold = 0xffae2f

export function createVillage(canvas, onNear, onWork, onCelebrated, missionId, completed) {
  const store = missionId === 'tienda'
  const clinic = missionId === 'clinica'
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene()
  scene.background = new T.Color(0x94def3)
  const camera = new T.OrthographicCamera(-8, 8, 5, -5, 0.1, 80)
  const sunlight = new T.DirectionalLight(store ? 0xffdeff : 0xffead0, 2.1)
  sunlight.position.set(-6, 12, 6)
  sunlight.castShadow = true
  sunlight.shadow.mapSize.set(2048, 2048)
  Object.assign(sunlight.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10 })
  sunlight.shadow.normalBias = .025
  scene.add(sunlight, new T.HemisphereLight(0xfffafa, 0xffd4bf, 1.65))

  const materials = new Map()
  const cube = new RoundedBoxGeometry(1, 1, 1, 1, .055)
  const sphere = new T.SphereGeometry(.5, 16, 12)
  function place(parent, object, x, y, z) {
    parent.add(object)
    object.position.set(x, y, z)
    return object
  }
  function group(parent, x, y, z) {
    return place(parent, new T.Group(), x, y, z)
  }
  function shape(parent, geometry, color, x, y, z, w, h, d) {
    if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color }))
    const mesh = new T.Mesh(geometry, materials.get(color))
    mesh.scale.set(w, h, d)
    mesh.castShadow = mesh.receiveShadow = true
    return place(parent, mesh, x, y, z)
  }
  const box = (parent, ...args) => shape(parent, cube, ...args)
  const ball = (parent, ...args) => shape(parent, sphere, ...args)
  const town = group(scene, 0, 0, 0)
  const paving = clinic ? [0xb4dad3, 0xcbe4df, 0xd8ece3] :
    store ? [0xadaacb, 0xc4badc, 0xb7b4da] : [0xeecba5, 0xf6d7b4, 0xf3d1aa]
  box(town, paving[0], 0, -.21, 0, 64, .36, 44)
  for (let row = 0; row < 16; row++) {
    for (let col = -10; col <= 10; col++) {
      const tile = paving[Math.abs(col * 13 + row * 7) % 3]
      box(town, tile, col * 1.6 + row % 2 * .8, -.05, row * .78, 1.58, .1, .76)
    }
  }

  function sneaker(parent, x, y, z, scale, color) {
    const shoe = group(parent, x, y, z)
    shoe.scale.setScalar(scale)
    box(shoe, 0xfffaff, 0, .11, 0, 2.32, .23, .78)
    ball(shoe, color, -.36, .3, 0, 1.6, .45, .78)
    box(shoe, color, .46, .49, 0, 1.25, .63, .76)
    box(shoe, ink, .68, .83, 0, .76, .1, .62)
    box(shoe, color, .05, .62, 0, .72, .44, .71).rotation.z = .58
    for (let i = 0; i < 3; i++) {
      box(shoe, 0xfffaff, -.49 + i * .2, .55 + i * .13, 0, .08, .09, .76)
      box(shoe, 0xfffaff, .16 + i * .22, .45, .39, .11, .34, .05).rotation.z = -.45
    }
  }

  function shop(x, wall, trim, sports = false, dental = false) {
    const house = group(town, x, 0, x ? -1.1 : 0)
    box(house, wall, 0, 2, -2.3, 7.9, 4, 4)
    box(house, trim, 0, 4.1, -2.3, 8.2, .34, 4.6)
    box(house, cream, 0, 3.85, -.24, 8, .14, .24)
    for (const side of [-1, 1]) {
      const window = group(house, side * 2.36, 0, -.15)
      if (dental) {
        box(window, 0xffffff, 0, 1.46, 0, 2.6, 2.25, .25)
        box(window, 0x5598aa, 0, 1.46, .13, 2.35, 2.02, .06)
        for (const offset of [-.64, .64]) {
          box(window, 0xa4eced, offset, 1.65, .18, .13, 1.35, .03).rotation.z = -.36
          box(window, mint, offset, .72, .31, .92, .6, .34)
          box(window, 0x77daca, offset, .55, .48, .92, .25, .54)
        }
        box(window, 0xffffff, 0, 1.52, .2, .09, 2.02, .08)
        continue
      }
      box(window, sports ? ink : wood, 0, 1.46, 0, 2.58, 2.14, .22)
      box(window, sports ? 0x382364 : 0x365365, 0, 1.46, .12, 2.35, 1.95, .08)
      if (sports) {
        for (const height of [.65, 1.49]) {
          box(window, 0xf1baff, 0, height, .24, 2.5, .08, .45)
          sneaker(window, 0, height + .05, .37, .75, height < 1 ? mint : 0xff507e)
        }
        continue
      }
      for (const height of [.65, 1.28]) {
        box(window, cream, 0, height, .24, 2.6, .11, .45)
        for (let j = -2; j <= 2; j++) {
          ball(window, j % 2 ? gold : 0xdf852d, j * .43, height + .18, .2, .41, .29, .36)
        }
      }
      box(window, cream, 0, 1.47, .3, .085, 2, .08)
      box(window, cream, 0, 2, .3, 2.45, .09, .08)
      box(house, cream, side * 3.84, 1.7, -.16, .21, 3.4, .3)
    }
    box(house, wood, 0, 1.32, -.1, 1.82, 2.64, .26)
    box(house, 0x276662, 0, 1.24, .04, 1.56, 2.48, .15)
    box(house, 0x94d0ce, 0, 1.64, .14, 1.23, 1.28, .05)
    ball(house, gold, .56, .91, .2, .17, .17, .17)
    if (sports) {
      box(house, ink, 0, 2.9, .27, 8.12, .26, 1.24)
      box(house, 0xffa0ff, 0, 2.91, .91, 8, .09, .05)
      for (const side of [-1, 1]) {
        box(house, trim, side * 3.88, 1.43, 0, .28, 2.86, .8)
        box(house, 0x82ffff, side * 3.88, 1.43, .42, .08, 2.86, .05)
      }
      return
    }
    for (let j = -8; j <= 8; j++) {
      const color = j % 2 ? cream : trim
      box(house, color, j * .46, 3, .24, .47, .15, 1.3).rotation.x = .36
      ball(house, color, j * .46, 2.75, .84, .49, .46, .21)
    }
  }
  if (clinic) {
    shop(0, 0xedfffd, mint, false, true)
    shop(-8, 0x9969e5, 0x5b36a7, true)
    const tooth = group(town, 0, 5, -.55)
    for (const side of [-1, 1]) {
      ball(tooth, 0xffffff, side * .32, .13, 0, 1.16, 1.1, .9)
      ball(tooth, 0xffffff, side * .39, -.26, 0, .58, 1.13, .72).rotation.z = -side * .23
      ball(tooth, ink, side * .28, .18, .46, .1, .15, .06)
      ball(tooth, 0xff989b, side * .46, .04, .44, .19, .08, .05)
      box(town, mint, side * 2.96, 3.52, .03, .65, .17, .22)
      box(town, mint, side * 2.96, 3.52, .03, .17, .65, .22)
    }
    shape(tooth, new T.TorusGeometry(.15, .025, 8, 20, Math.PI), ink, 0, .06, .46, 1, .7, 1).rotation.z = Math.PI
  } else if (store) {
    shop(0, 0x9969e5, 0x5b36a7, true)
    shop(-8, 0xffbc63, red)
    sneaker(town, 0, 4.28, -.44, 1.53, 0x9759fa)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const parcel = group(town, side * 3.08, .19 + i * .4, .85)
        parcel.rotation.y = (i - 1) * .25
        box(parcel, i % 2 ? ink : 0x8252cd, 0, 0, 0, .9, .37, .66)
        box(parcel, 0xe7dfff, 0, .16, 0, .94, .09, .69)
        box(parcel, cream, .16, 0, .34, .34, .13, .01)
      }
    }
  } else {
    shop(0, 0xffbc63, red)
    shop(-8, 0xab96da, 0x8057ba, true)
  }
  shop(8, clinic ? 0xffbc63 : 0x98ded1, clinic ? red : mint, false, !clinic)
  box(town, clinic ? 0x116378 : store ? ink : wood, 0, 3.65, .1, 4.1, .88, .32)
  const sign = document.createElement('canvas')
  sign.width = 1024
  sign.height = 192
  const ctx = sign.getContext('2d')
  ctx.fillStyle = '#fff1d8'
  ctx.font = store ? 'italic 900 135px Arial' : 'bold 152px Georgia'
  ctx.textAlign = 'center'
  ctx.fillText(clinic ? 'Sonrisas' : store ? 'PASO FIRME' : 'La Espiga', 512, 145, 980)
  const map = new T.CanvasTexture(sign)
  map.colorSpace = T.SRGBColorSpace
  const lettering = new T.Mesh(new T.PlaneGeometry(3.94, .76), new T.MeshBasicMaterial({ map, transparent: true }))
  place(town, lettering, 0, 3.65, .27)
  if (!store && !clinic) for (let i = -3; i <= 3; i++) {
    const size = 1.3 - Math.abs(i) * .24
    ball(town, i % 2 ? 0xe27b1d : gold, i * .38, 4.82 - i * i * .055, -.35, .7, size, size).rotation.z = -i * .35
  }
  if (completed) {
    const colors = [gold, mint, 0xff6085, 0x9084ff]
    const pennant = new T.ConeGeometry(.16, .36, 3)
    for (let i = 0; i <= 24; i++) {
      const x = (i - 12) * .32
      const y = 2.67 - .28 * Math.abs(Math.sin(i * Math.PI / 12))
      ball(town, 0xffe170, x, y, 1, .13, .16, .13)
      if (i % 2) shape(town, pennant, colors[(i >> 1) % 4], x, y - .19, 1, 1, 1, .24).rotation.z = Math.PI
    }
    for (const side of [-1, 1]) {
      const bouquet = group(town, side * 3.68, 1, .94)
      for (let i = -1; i <= 1; i++) {
        const height = i === 0 ? 1.33 : 1.02
        box(bouquet, cream, i * .14, height / 2, 0, .018, height, .018).rotation.z = -i * .28
        ball(bouquet, colors[i + 1], i * .29, height, 0, .45, .56, .46)
        ball(bouquet, 0xffffff, i * .29 - .07, height + .11, .18, .064, .11, .04)
      }
    }
  }
  for (const side of [-1, 1]) {
    for (const [x, z] of [[4.8, .45], [6.8, 5.5], [3.9, 8.7], [10, 3]]) {
      const tree = group(town, side * x, 0, z)
      box(tree, wood, 0, 1, 0, .32, 2, .32)
      ball(tree, 0x4caa60, 0, 2.26, 0, 2.2, 2.35, 2)
      ball(tree, 0x82c853, -.35, 2.95, .1, 1.66, 1.72, 1.6)
      ball(tree, 0x64b94a, .6, 2.45, .45, 1.4, 1.48, 1.28)
      box(tree, 0xb96848, 0, .27, 0, 1.62, .54, 1.5)
      box(tree, 0x739d48, 0, .55, 0, 1.54, .14, 1.44)
    }
    for (const z of store ? [5.8] : [.68, 5.8]) {
      const planter = group(town, side * (z < 1 ? 3.44 : 4.6), 0, z)
      box(planter, wood, 0, .25, 0, 1.24, .5, .72)
      for (let i = -2; i <= 2; i++) {
        ball(planter, 0x58a442, i * .23, .54, 0, .45, .47, .52)
        ball(planter, i % 2 ? 0xff7386 : gold, i * .23, .73, .15, .24, .25, .24)
      }
    }
  }
  const deskX = -1.58
  const desk = group(town, deskX, 0, 2)
  box(desk, 0xc97b43, 0, .67, 0, 1.78, .13, .9)
  for (const x of [-.72, .72]) {
    for (const z of [-.32, .32]) box(desk, wood, x, .32, z, .1, .64, .1)
  }
  box(desk, wood, 0, .2, -.83, .69, .4, .63)
  box(desk, mint, 0, .43, -.83, .77, .12, .7)
  box(desk, ink, 0, .76, -.08, .92, .06, .58)
  const lid = group(scene, deskX, .805, 2.21)
  box(lid, ink, 0, 0, -.29, .92, .06, .58)
  box(lid, 0x56e8f6, 0, -.033, -.29, .84, .015, .5)
  ball(lid, cream, 0, .034, -.29, .16, .01, .16)

  // Batch the fixed scenery into one draw call per shape.
  town.updateMatrixWorld()
  for (const geometry of [cube, sphere]) {
    const parts = []
    town.traverse(obj => { if (obj.geometry === geometry) parts.push(obj) })
    const batch = new T.InstancedMesh(geometry, new T.MeshStandardMaterial(), parts.length)
    parts.forEach((part, index) => {
      batch.setMatrixAt(index, part.matrixWorld)
      batch.setColorAt(index, part.material.color)
      part.removeFromParent()
    })
    batch.castShadow = batch.receiveShadow = true
    scene.add(batch)
  }

  function character(x, z, npc) {
    const root = group(scene, x, 0, z)
    const body = group(root, 0, .6, 0)
    const skin = npc ? 0xc87c50 : 0xffb479
    const hair = npc ? 0x693933 : 0x332633
    const shirt = npc ? (clinic ? 0xffffff : store ? 0x7645cd : red) : mint
    const arms = []
    const legs = []
    ball(body, shirt, 0, .23, 0, .76, .82, .6)
    ball(body, hair, 0, .98, -.06, 1.02, .98, .94)
    ball(body, skin, 0, .93, .08, .98, .9, .88)
    for (const side of [-1, 1]) {
      ball(body, skin, side * .48, .9, .07, .17, .22, .14)
      ball(body, ink, side * .18, .96, .49, .082, .13, .056)
      ball(body, 0xff8266, side * .275, .84, .43, .13, .062, .05)
      const arm = group(body, side * .36, .43, 0)
      ball(arm, shirt, 0, -.16, 0, .23, .43, .26)
      ball(arm, skin, 0, -.4, 0, .22, .23, .24)
      arms.push(arm)
      const leg = group(body, side * .17, -.04, 0)
      box(leg, ink, 0, -.23, 0, .255, .47, .29)
      box(leg, cream, 0, -.46, .05, .29, .19, .42)
      legs.push(leg)
      ball(body, hair, side * .28, 1.24, .3, .47, .28, .33).rotation.z = -side * .5
    }
    const mouth = ball(body, wood, 0, .79, .498, .115, .04, .03)
    if (npc && clinic) {
      ball(body, hair, 0, 1.45, -.24, .66, .64, .6)
      ball(body, mint, 0, 1.38, -.2, .68, .13, .64)
      box(body, mint, 0, .28, .28, .19, .42, .065)
      box(body, ink, -.19, .27, .27, .14, .1, .05)
      for (const side of [-1, 1]) {
        shape(body, new T.TorusGeometry(.135, .015, 6, 18), ink, side * .185, .96, .522, 1.12, 1, 1)
      }
      box(body, ink, 0, .96, .52, .08, .025, .03)
    } else if (npc && store) {
      ball(body, ink, 0, 1.34, 0, 1.09, .57, 1.03)
      box(body, 0x884adc, 0, 1.33, -.44, .96, .1, .62)
      box(body, cream, 0, .28, .295, .41, .08, .05).rotation.z = .35
      for (const side of [-1, 1]) {
        box(body, ink, side * .19, .97, .51, .32, .2, .05)
        box(body, 0x87dcec, side * .15, 1, .54, .11, .04, .02).rotation.z = .4
      }
      box(body, ink, 0, .98, .5, .12, .04, .06)
    } else if (npc) {
      box(body, cream, 0, .2, .275, .5, .58, .1)
      box(body, cream, 0, 1.43, 0, .91, .26, .78)
      for (const i of [-1, 0, 1]) ball(body, 0xfff8ec, i * .32, 1.63, 0, .57, .51, .78)
    } else {
      ball(body, gold, 0, 1.34, 0, 1.12, .57, 1.05)
      ball(body, 0xfd8626, 0, 1.31, .42, 1.08, .104, .62)
      box(body, ink, 0, .28, -.31, .59, .63, .28)
      box(body, gold, 0, .23, -.47, .43, .29, .075)
    }
    return { root, body, arms, legs, mouth }
  }
  const player = character(0, 5, false)
  const client = character(1.55, 1.12, true)
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const miso = group(scene, 1.05, 0, 5.25)
  const fur = 0xff962d
  const head = group(miso, 0, .78, .11)
  ball(miso, fur, 0, .38, 0, .65, .67, .73)
  ball(miso, cream, 0, .36, .24, .43, .5, .32)
  ball(miso, mint, 0, .56, 0, .71, .17, .69)
  ball(miso, gold, 0, .5, .37, .13, .14, .09)
  ball(head, fur, 0, 0, 0, .91, .73, .77)
  const ear = new T.ConeGeometry(.21, .46, 4)
  const paws = []
  for (const side of [-1, 1]) {
    shape(head, ear, fur, side * .29, .31, 0, 1, 1, .8).rotation.z = -side * .24
    shape(head, ear, 0xff9c92, side * .3, .33, .09, .56, .6, .48).rotation.z = -side * .24
    ball(head, ink, side * .18, .04, .356, .117, .16, .074)
    ball(head, 0xffffff, side * .18 - .018, .075, .39, .038, .047, .02)
    ball(head, cream, side * .085, -.095, .355, .24, .19, .12)
    for (const z of [-.19, .19]) paws.push(ball(miso, cream, side * .19, .1, z, .22, .2, .28))
  }
  ball(head, 0x783834, 0, -.057, .421, .082, .062, .05)
  const tail = group(miso, 0, .24, -.25)
  for (let i = 0; i < 7; i++) {
    ball(tail, i > 4 ? cream : fur, .28 * Math.sin(i * .34), i * .116, -i * .055, .17, .21, .17)
  }
  function followPlayer(time, dt) {
    const cheering = step === 'celebrate'
    const focused = step === 'talk' || cheering
    const x = focused ? -.68 : step === 'work' ? -.18 : pos.x + (pos.x > 3.2 ? -1 : 1)
    const z = focused ? 1.95 : step === 'work' ? 2.9 : Math.max(1.1, pos.z + .32)
    const walking = Math.hypot(x - miso.position.x, z - miso.position.z) > .14
    miso.position.x = T.MathUtils.damp(miso.position.x, x, 6, dt)
    miso.position.z = T.MathUtils.damp(miso.position.z, z, 6, dt)
    miso.rotation.y = T.MathUtils.damp(miso.rotation.y, focused ? .45 : -.3, 6, dt)
    if (reducedMotion) return
    head.rotation.z = near ? .2 : .05 * Math.sin(time * 3)
    tail.rotation.z = .45 * Math.sin(time * (near ? 7 : 3))
    const stride = walking ? Math.sin(time * 16) * .08 : 0
    paws.forEach((paw, i) => { paw.position.y = .1 + (i === 0 || i === 3 ? stride : -stride) })
    miso.position.y = cheering ? client.root.position.y * .85 : Math.abs(stride) * .45
  }
  function visitor(side, color, hair) {
    const root = group(scene, 0, 0, 0)
    const skin = side < 0 ? 0xf1a375 : 0xa36146
    const body = group(root, 0, .51, 0)
    const legs = []
    ball(body, color, 0, .21, 0, .65, .78, .54)
    ball(body, skin, 0, .81, .04, .83, .83, .77)
    ball(body, hair, 0, 1.05, -.05, .9, .6, .86)
    for (const sign of [-1, 1]) {
      ball(body, ink, sign * .14, .83, .4, .07, .11, .05)
      ball(body, hair, sign * .35, .93, 0, .2, .4, .48)
      ball(body, color, sign * .32, .2, .14, .2, .31, .22)
      ball(body, skin, sign * .31, .13, .29, .19, .18, .22)
      const leg = group(body, sign * .14, -.04, 0)
      box(leg, ink, 0, -.18, 0, .22, .37, .25)
      box(leg, cream, 0, -.4, .03, .26, .14, .37)
      legs.push(leg)
    }
    if (side < 0) ball(body, hair, 0, 1.24, -.31, .45, .45, .45)
    const purchase = group(body, 0, .16, .43)
    if (store) {
      box(purchase, 0x7245c5, 0, 0, 0, .66, .27, .43)
      box(purchase, cream, 0, .13, 0, .7, .07, .46)
    } else if (clinic) {
      box(purchase, ink, 0, 0, 0, .28, .41, .06)
      box(purchase, mint, 0, 0, .04, .23, .34, .025)
      box(purchase, cream, 0, 0, .06, .15, .04, .01)
      box(purchase, cream, 0, 0, .06, .04, .15, .01)
    } else {
      box(purchase, 0xc9803f, 0, 0, 0, .55, .43, .31)
      for (const sign of [-1, 1]) {
        ball(purchase, gold, sign * .12, .25, 0, .22, .48, .22).rotation.z = -sign * .23
      }
    }
    return { root, side, body, legs, purchase }
  }
  const visitors = completed ? [visitor(-1, 0xe44969, 0x713e26), visitor(1, 0x498af2, 0x322238)] : []
  let plazaTime = 0
  function updateVisitors(dt) {
    plazaTime += dt
    for (const guest of visitors) {
      const { root, body, legs, side, purchase } = guest
      const t = reducedMotion ? 4.5 : (plazaTime + (side < 0 ? 1.5 : 3.7)) % 10
      const travel = Math.min(1, t / 3.6, (10 - t) / 3.6)
      const stride = travel < 1 ? Math.sin(t * 11) * .48 : 0
      root.position.set(side * (9 - travel * 6.12), 0, 4.35 - travel * 2.2)
      root.rotation.y = side * (-1.92 + 1.35 * T.MathUtils.smoothstep(t, 3.5, 4.1)
        + 2.03 * T.MathUtils.smoothstep(t, 5.7, 6.4))
      body.position.y = .51 + Math.abs(stride) * .14
      legs[0].rotation.x = stride
      legs[1].rotation.x = -stride
      purchase.visible = reducedMotion || t >= 5.6
      root.visible = step !== 'work' && step !== 'talk' && (step !== 'celebrate' || celebrationDone)
    }
  }
  let celebrationTime = 0
  let celebrationDone = false
  let portrait = 0
  const confetti = []
  function startCelebration() {
    player.root.position.set(.12, 0, 1.52)
    player.root.rotation.y = 1.05
    client.root.rotation.y = -.42
    client.mouth.visible = false
    const smile = new T.TorusGeometry(.105, .021, 8, 20, Math.PI)
    shape(client.body, smile, 0x58292b, 0, .86, .504, 1, .8, 1).rotation.z = Math.PI
    if (reducedMotion) return
    const colors = [red, gold, mint, cream, 0xb376ff]
    const geometry = new T.BoxGeometry(1, 1, 1)
    for (let i = 0; i < 44; i++) {
      const piece = shape(scene, geometry, colors[i % colors.length], 0, 0, 0, .08, .16, .025)
      piece.castShadow = false
      confetti.push(piece)
    }
  }
  function celebrate(dt) {
    celebrationTime += dt
    const t = celebrationTime
    const jump = Math.max(0, t - .18)
    const phase = (jump % .62) / .62
    const lift = reducedMotion || jump > 1.24 ? 0 : 4 * phase * (1 - phase)
    client.root.position.y = lift * (jump < .62 ? .5 : .32)
    client.body.rotation.z = reducedMotion ? 0 : Math.sin(t * 5) * .055
    const cheer = reducedMotion ? 1 : T.MathUtils.smoothstep(t, .06, .36)
    for (let i = 0; i < 2; i++) {
      client.arms[i].rotation.z = (i ? 1 : -1) * cheer * (2.22 + .3 * lift)
      client.legs[i].rotation.x = .62 * lift
    }
    player.arms[1].rotation.z = cheer * (reducedMotion ? 1.9 : 1.9 + .23 * Math.sin(t * 9))
    confetti.forEach((piece, i) => {
      const age = t - .24 - (i % 4) * .12
      const side = i % 2 ? 1 : -1
      const y = 1.7 + age * (3 + i % 7 * .46) - 4.8 * age * age
      piece.visible = age >= 0 && y > 0
      piece.position.set(.9 + side * (1.45 + age * (Math.sin(i * 53) * 3)), y, 1.6 + Math.sin(i) * 1.2)
      piece.rotation.set(i + age * 6, age * 4, age * 8)
    })
    if (!celebrationDone && (t >= 1.48 || reducedMotion)) {
      celebrationDone = true
      onCelebrated()
    }
  }
  const letter = group(scene, -1.6, .55, 3.8)
  box(letter, cream, 0, 0, 0, .94, .62, .11)
  for (const side of [-1, 1]) box(letter, wood, side * .22, .12, .064, .55, .035, .02).rotation.z = side * .58
  ball(letter, red, 0, -.03, .1, .21, .21, .08)
  const mark = group(scene, 1.55, 3, 1.12)
  box(mark, gold, 0, .12, 0, .2, .53, .2)
  ball(mark, gold, 0, -.29, 0, .22, .22, .22)
  const ring = new T.Mesh(new T.RingGeometry(.78, .88, 48), new T.MeshBasicMaterial({ color: 0xfff470 }))
  ring.rotation.x = -Math.PI / 2
  scene.add(ring)
  const trail = Array.from({ length: 10 }, () => {
    const arrow = group(scene, 0, .025, 0)
    for (const side of [-1, 1]) {
      const stripe = box(arrow, 0x116378, side * .105, 0, 0, .32, .025, .14)
      stripe.rotation.y = side * .67
      const light = box(arrow, 0x66fff5, side * .105, .02, 0, .28, .02, .075)
      light.rotation.y = stripe.rotation.y
    }
    return arrow
  })
  function pointTrail(time) {
    const dx = ring.position.x - pos.x
    const dz = ring.position.z - pos.z
    const distance = Math.hypot(dx, dz)
    trail.forEach((arrow, index) => {
      const offset = .62 + index * .56
      arrow.visible = ring.visible && !near && offset < distance - .9
      if (!arrow.visible) return
      arrow.position.set(pos.x + dx * offset / distance, .025, pos.z + dz * offset / distance)
      arrow.rotation.y = Math.atan2(dx, dz)
      arrow.scale.setScalar(reducedMotion ? 1 : 1 + .17 * Math.cos(time * 5 - index * 1.2))
    })
  }
  const pos = player.root.position
  const keys = new Set()
  const ray = new T.Raycaster()
  const floor = new T.Plane(new T.Vector3(0, 1, 0), 0)
  let goal = null
  let step = 'walk'
  let near = false
  let seatedTime = 0
  let previous = performance.now()
  let aspect = 1
  const clamp = T.MathUtils.clamp
  function resize() {
    const { clientWidth, clientHeight } = canvas
    renderer.setSize(clientWidth, clientHeight, false)
    aspect = clientWidth / clientHeight
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  function keyDown(event) {
    if (event.code.startsWith('Arrow')) event.preventDefault()
    keys.add(event.code)
  }
  function keyUp(event) { keys.delete(event.code) }
  function clearKeys() { keys.clear() }
  function point(event) {
    if (!['walk', 'client', 'visit'].includes(step)) return
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera({
      x: 2 * (event.clientX - rect.left) / rect.width - 1,
      y: 1 - 2 * (event.clientY - rect.top) / rect.height,
    }, camera)
    const target = step === 'walk' ? letter : client.root
    if (ray.intersectObject(target).length || (mark.visible && ray.intersectObject(mark).length)) {
      goal = target.position.clone()
      if (step !== 'walk') {
        goal.x -= 1.08
        goal.z += .68
      } else goal.z += .95
    } else {
      goal = ray.ray.intersectPlane(floor, new T.Vector3())
    }
  }
  window.addEventListener('keydown', keyDown)
  window.addEventListener('keyup', keyUp)
  window.addEventListener('blur', clearKeys)
  canvas.addEventListener('pointerdown', point)

  function move(dt) {
    const held = (a, b) => Number(keys.has(a) || keys.has(b))
    const direction = new T.Vector3(held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft'), 0,
      held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp'))
    if (direction.lengthSq()) goal = null
    if (goal) {
      direction.subVectors(goal, pos)
      direction.y = 0
      if (direction.length() < .12) goal = null
    }
    if (direction.lengthSq() < .001) return false
    direction.normalize().multiplyScalar(3.6 * dt)
    const x = clamp(pos.x + direction.x, -5.6, 5.6)
    const z = clamp(pos.z + direction.z, .88, 6.8)
    function free(px, pz) {
      return !(Math.abs(px - deskX) < 1.18 && pz < 2.75) &&
        Math.hypot(px - 1.55, pz - 1.12) > .9 &&
        !(Math.abs(px) > 2.55 && pz < 1.7) &&
        !(Math.abs(px) > 3.6 && pz > 5.1)
    }
    const before = pos.clone()
    if (free(x, pos.z)) pos.x = x
    if (free(pos.x, z)) pos.z = z
    if (before.equals(pos)) {
      goal = null
      return false
    }
    player.root.rotation.y = Math.atan2(direction.x, direction.z)
    return true
  }
  function frame(now) {
    const dt = Math.min((now - previous) / 1000, .05)
    previous = now
    const time = now / 1000
    const tutorial = step === 'walk' || step === 'lesson'
    const working = step === 'work'
    let moving = false
    let sit = 0
    let zoom = 0
    if (step === 'talk') {
      const delta = new T.Vector3(.47, 0, 1.8).sub(pos)
      moving = delta.length() > .05
      pos.add(delta.clampLength(0, dt * 4))
      player.root.rotation.y = 2.05
      client.root.rotation.y = -.89
    } else if (working) {
      const destination = new T.Vector3(deskX, 0, 1.17)
      const delta = destination.sub(pos)
      if (delta.length() > .04) {
        player.root.rotation.y = Math.atan2(delta.x, delta.z)
        pos.add(delta.clampLength(0, dt * 3.25))
        moving = true
      } else {
        seatedTime += dt
        player.root.rotation.y = 0
        sit = T.MathUtils.smoothstep(seatedTime, 0, .54)
        zoom = T.MathUtils.smoothstep(seatedTime, 0, 1.4)
        lid.rotation.x = 1.78 * T.MathUtils.smoothstep(seatedTime, .52, 1.28)
        if (seatedTime > 2.65) {
          renderer.setAnimationLoop(null)
          onWork()
          return
        }
      }
    } else if (step === 'walk' || step === 'client' || step === 'visit') {
      client.root.rotation.y = 0
      moving = move(dt)
      const target = tutorial ? letter.position : client.root.position
      const close = Math.hypot(pos.x - target.x, pos.z - target.z) < 1.55
      if (near !== close) {
        if (close) goal = null
        near = close
        onNear(near)
      }
    }
    letter.visible = tutorial
    updateVisitors(dt)
    mark.visible = step === 'client'
    ring.visible = step === 'walk' || mark.visible
    ring.position.set(tutorial ? -1.6 : 1.55, .02, tutorial ? 3.8 : 1.12)
    pointTrail(time)
    mark.position.y = 2.97 + .12 * Math.sin(time * 3)
    letter.position.y = .62 + .1 * Math.sin(time * 3)
    client.body.position.y = .6 + .02 * Math.sin(time * 3)
    client.arms[1].rotation.x = mark.visible ? -1.9 + .3 * Math.sin(time * 5) : 0
    const swing = moving ? .55 * Math.sin(time * 13) : 0
    player.body.position.y = .6 + Math.abs(swing) * .13 - sit * .08
    for (let i = 0; i < 2; i++) {
      const stride = i ? swing : -swing
      player.legs[i].rotation.x = stride - sit * 1.46
      player.arms[i].rotation.x = -stride - sit * (1.32 + .11 * Math.sin(time * 16 + i * 3))
    }
    const celebrating = step === 'celebrate'
    if (celebrating) celebrate(dt)
    followPlayer(time, dt)
    const reveal = celebrating && celebrationDone
    const closeUp = step === 'talk' || (celebrating && !reveal)
    portrait = reducedMotion ? Number(closeUp) : T.MathUtils.damp(portrait, closeUp ? 1 : 0, 9, dt)
    const portraitHeight = Math.max(7.7, 4.6 / aspect)
    const plazaWidth = step === 'visit' || reveal ? 8.8 : 6.5
    const distance = T.MathUtils.lerp(Math.max(store || clinic ? 11.6 : 10.35, plazaWidth / aspect), portraitHeight, portrait)
    const height = T.MathUtils.lerp(distance, 4.55, zoom)
    const focus = new T.Vector3(pos.x * (aspect < 1 ? .64 : .25), 1.52, 2.3 + (pos.z - 3) * .45)
    const shift = celebrating ? .075 : .285
    if (reveal) focus.set(0, .85, 2.1)
    focus.lerp(new T.Vector3(.88, 1.15, 1.45), portrait)
    focus.lerp(new T.Vector3(deskX, .93, 1.52), zoom)
    const offset = height * shift * (celebrating ? 1 : portrait)
    camera.top = height / 2 - offset
    camera.bottom = -height / 2 - offset
    camera.right = height / 2 * aspect
    camera.left = -camera.right
    camera.position.copy(focus).add(new T.Vector3(zoom * 9, 9 - zoom * 3, 16 - zoom * 8))
    camera.lookAt(focus)
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
  }
  renderer.setAnimationLoop(frame)
  return {
    setStep(value) {
      step = value
      if (value === 'celebrate') {
        portrait = 1
        startCelebration()
      }
      if (value === 'walk' || value === 'client' || value === 'visit') {
        near = false
        onNear(false)
      }
      goal = null
      keys.clear()
    },
    dispose() {
      renderer.setAnimationLoop(null)
      observer.disconnect()
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', clearKeys)
      canvas.removeEventListener('pointerdown', point)
      scene.traverse(obj => {
        if (obj.isInstancedMesh) obj.dispose()
        obj.geometry?.dispose()
        obj.material?.dispose()
      })
      map.dispose()
      sunlight.shadow.dispose()
      renderer.dispose()
    },
  }
}
