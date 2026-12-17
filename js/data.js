/* ==========================================================================
   SUNNY ENGLISH 3D - Kho Từ Vựng Cho Bé (5 Chủ Đề x 5 Từ = 25 Mô Hình 3D)
   ========================================================================== */

window.SUNNY_TOPICS = [
  {
    id: 'animals',
    name: 'Động Vật',
    enName: 'Animals',
    icon: '🦁',
    color: '#ff6b6b',
    skyTop: '#38b6ff',
    islandColor: 0x6dd47e,
    words: [
      { id: 'cat', word: 'CAT', phonetic: '/kæt/', vi: 'Con mèo', emoji: '🐱', example: 'Meow! A cute orange cat!', soundText: 'Cat! Meow meow!' },
      { id: 'dog', word: 'DOG', phonetic: '/dɒɡ/', vi: 'Con chó', emoji: '🐶', example: 'Woof! A happy puppy dog!', soundText: 'Dog! Woof woof!' },
      { id: 'duck', word: 'DUCK', phonetic: '/dʌk/', vi: 'Con vịt', emoji: '🦆', example: 'Quack! A yellow duck!', soundText: 'Duck! Quack quack!' },
      { id: 'bear', word: 'BEAR', phonetic: '/beər/', vi: 'Con gấu', emoji: '🐻', example: 'A cuddly brown bear!', soundText: 'Bear!' },
      { id: 'fish', word: 'FISH', phonetic: '/fɪʃ/', vi: 'Con cá', emoji: '🐠', example: 'Splash! A swimming fish!', soundText: 'Fish!' }
    ]
  },
  {
    id: 'fruits',
    name: 'Trái Cây',
    enName: 'Fruits',
    icon: '🍎',
    color: '#ff9f1c',
    skyTop: '#48cae4',
    islandColor: 0x80ed99,
    words: [
      { id: 'apple', word: 'APPLE', phonetic: '/ˈæp.əl/', vi: 'Quả táo', emoji: '🍎', example: 'Yummy! A sweet red apple!', soundText: 'Apple!' },
      { id: 'banana', word: 'BANANA', phonetic: '/bəˈnɑː.nə/', vi: 'Quả chuối', emoji: '🍌', example: 'A sweet yellow banana!', soundText: 'Banana!' },
      { id: 'orange', word: 'ORANGE', phonetic: '/ˈɒr.ɪndʒ/', vi: 'Quả cam', emoji: '🍊', example: 'A juicy fresh orange!', soundText: 'Orange!' },
      { id: 'grape', word: 'GRAPE', phonetic: '/ɡreɪp/', vi: 'Chùm nho', emoji: '🍇', example: 'Sweet purple grapes!', soundText: 'Grape!' },
      { id: 'pear', word: 'PEAR', phonetic: '/peər/', vi: 'Quả lê', emoji: '🍐', example: 'A crunchy green pear!', soundText: 'Pear!' }
    ]
  },
  {
    id: 'vehicles',
    name: 'Xe Cộ',
    enName: 'Vehicles',
    icon: '🚀',
    color: '#118ab2',
    skyTop: '#4ea8de',
    islandColor: 0x72efdd,
    words: [
      { id: 'car', word: 'CAR', phonetic: '/kɑːr/', vi: 'Xe ô tô', emoji: '🚗', example: 'Beep beep! Fast red car!', soundText: 'Car! Beep beep!' },
      { id: 'bus', word: 'BUS', phonetic: '/bʌs/', vi: 'Xe buýt', emoji: '🚌', example: 'Big yellow school bus!', soundText: 'Bus!' },
      { id: 'plane', word: 'PLANE', phonetic: '/pleɪn/', vi: 'Máy bay', emoji: '✈️', example: 'Flying high in the sky!', soundText: 'Plane!' },
      { id: 'rocket', word: 'ROCKET', phonetic: '/ˈrɒk.ɪt/', vi: 'Tên lửa', emoji: '🚀', example: 'Three, two, one, blast off!', soundText: 'Rocket!' },
      { id: 'boat', word: 'BOAT', phonetic: '/bəʊt/', vi: 'Chiếc thuyền', emoji: '⛵', example: 'Sailing on the blue sea!', soundText: 'Boat!' }
    ]
  },
  {
    id: 'nature',
    name: 'Thiên Nhiên',
    enName: 'Nature',
    icon: '🌈',
    color: '#06d6a0',
    skyTop: '#56cfe1',
    islandColor: 0x57cc99,
    words: [
      { id: 'sun', word: 'SUN', phonetic: '/sʌn/', vi: 'Mặt trời', emoji: '☀️', example: 'Bright and warm sun!', soundText: 'Sun!' },
      { id: 'moon', word: 'MOON', phonetic: '/muːn/', vi: 'Mặt trăng', emoji: '🌙', example: 'Goodnight yellow moon!', soundText: 'Moon!' },
      { id: 'star', word: 'STAR', phonetic: '/stɑːr/', vi: 'Ngôi sao', emoji: '⭐', example: 'Twinkle twinkle little star!', soundText: 'Star!' },
      { id: 'tree', word: 'TREE', phonetic: '/triː/', vi: 'Cái cây', emoji: '🌳', example: 'A tall green tree!', soundText: 'Tree!' },
      { id: 'cloud', word: 'CLOUD', phonetic: '/klaʊd/', vi: 'Đám mây', emoji: '☁️', example: 'Soft fluffy white cloud!', soundText: 'Cloud!' }
    ]
  },
  {
    id: 'toys',
    name: 'Đồ Chơi',
    enName: 'Toys',
    icon: '🤖',
    color: '#9b5de5',
    skyTop: '#64dfdf',
    islandColor: 0xffcad4,
    words: [
      { id: 'ball', word: 'BALL', phonetic: '/bɔːl/', vi: 'Quả bóng', emoji: '⚽', example: 'Bounce the colorful ball!', soundText: 'Ball!' },
      { id: 'robot', word: 'ROBOT', phonetic: '/ˈrəʊ.bɒt/', vi: 'Người máy', emoji: '🤖', example: 'Beep boop! Friendly robot!', soundText: 'Robot!' },
      { id: 'cake', word: 'CAKE', phonetic: '/keɪk/', vi: 'Bánh kem', emoji: '🎂', example: 'Yummy birthday cake!', soundText: 'Cake!' },
      { id: 'crown', word: 'CROWN', phonetic: '/kraʊn/', vi: 'Vương miện', emoji: '👑', example: 'A shiny golden crown!', soundText: 'Crown!' },
      { id: 'heart', word: 'HEART', phonetic: '/hɑːrt/', vi: 'Trái tim', emoji: '❤️', example: 'A big red heart!', soundText: 'Heart!' }
    ]
  }
];

window.PRAISE_MESSAGES = [
  { en: 'Awesome!', vi: 'Giỏi quá! 🌟' },
  { en: 'Great job!', vi: 'Tuyệt vời! 🎉' },
  { en: 'Super Star!', vi: 'Siêu sao nhí! ⭐' },
  { en: 'Well done!', vi: 'Xuất sắc luôn! 🥳' },
  { en: 'Bravo!', vi: 'Hoan hô bé! 👏' }
];
