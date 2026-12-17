export interface DestinationDish {
  id: string;
  name: string;
  tagline: string;
  locationLabel: string;
  description: string;
  ingredients: string[];
  flavorCharacteristics: string;
  localStory: string;
  culturalSignificance: string;
  mapsQuery: string;
  imageUrl: string;
  attribution: string;
  license: string;
}

export type CultureCategory =
  | "Trang phục truyền thống"
  | "Di tích lịch sử"
  | "Kiến trúc cổ"
  | "Nghề thủ công & Lễ hội";

export interface DestinationCultureItem {
  id: string;
  category: CultureCategory;
  title: string;
  associatedDestination: string;
  description: string;
  culturalSignificance: string;
  mapsQuery: string;
  imageUrl: string;
  attribution: string;
  license: string;
}

export interface DestinationWorld {
  id: string;
  name: string;
  province: string;
  regionLabel: "Miền Bắc" | "Miền Trung" | "Miền Nam";
  englishSubtitle: string;
  coordinatesLabel: string;
  editorialHeadline: string;
  shortHook: string;
  story: string;
  accentColor: string;
  heroDesktopUrl: string;
  heroMobileUrl: string;
  midgroundUrl: string;
  depthMapUrl: string;
  heroAttribution: string;
  heroLicense: string;
  heroSourceUrl: string;
  mapsDestination: string;
  placeKeywords: string[];
  aiItineraryPrompt: string;
  dishes: DestinationDish[];
  cultureItems: DestinationCultureItem[];
}

export const DESTINATION_WORLDS: DestinationWorld[] = [
  {
    id: "hoi-an",
    name: "Hội An",
    province: "Quảng Nam",
    regionLabel: "Miền Trung",
    englishSubtitle: "THE LIVING HERITAGE PORT",
    coordinatesLabel: "15.8801° N · 108.3380° E",
    editorialHeadline: "Thương cảng cổ tường vàng bên dòng sông Hoài",
    shortHook:
      "Dạo bước giữa những mái ngói âm dương rêu phong, ánh đèn lồng lụa thủ công và hương vị ẩm thực xứ Quảng lắng đọng qua bốn thế kỷ.",
    story:
      "Từ thế kỷ XVI–XVII, Hội An (Faifo) là thương cảng quốc tế phồn thịnh bậc nhất Đàng Trong, nơi giao thoa kiến trúc Việt, Hoa, Nhật và phương Tây. Ngày nay, phố cổ vẫn giữ nguyên nhịp sống chậm rãi bên sông Hoài với giếng cổ Bá Lễ, Chùa Cầu bốn trăm năm tuổi, làng rau Trà Quế và làng gốm Thanh Hà.",
    accentColor: "#b45309",
    heroDesktopUrl: "/images/immersive/destinations/hoi-an-hero-desktop.webp",
    heroMobileUrl: "/images/immersive/destinations/hoi-an-hero-mobile.webp",
    midgroundUrl: "/images/immersive/destinations/hoi-an-midground.webp",
    depthMapUrl: "/images/immersive/destinations/hoi-an-depth.webp",
    heroAttribution: "Steffen Schmitz · Wikimedia Commons",
    heroLicense: "CC BY-SA 4.0",
    heroSourceUrl:
      "https://commons.wikimedia.org/wiki/File:H%E1%BB%99i_An,_Ancient_Town,_2020-01_CN-05.jpg",
    mapsDestination: "Phố cổ Hội An, Quảng Nam, Việt Nam",
    placeKeywords: ["hội an", "hoi an", "chùa cầu", "chua cau", "mỹ sơn", "cù lao chàm", "quảng nam"],
    aiItineraryPrompt:
      "Hãy lập lịch trình chi tiết 2 ngày 1 đêm tại Hội An (Quảng Nam) kết hợp tham quan Chùa Cầu, Phố cổ, Thánh địa Mỹ Sơn, làng gốm Thanh Hà và thưởng thức Cao lầu, Bánh mì Hội An, Mì Quảng.",
    dishes: [
      {
        id: "cao-lau",
        name: "Cao lầu",
        tagline: "Sợi mì vàng dai đặc trưng của thương cảng cổ",
        locationLabel: "Khu phố cổ & Chợ Hội An",
        description:
          "Cao lầu là món mì trứ danh gắn liền với địa danh Hội An, gồm sợi mì vàng dẻo ăn cùng thịt xá xíu rim đậm, da heo chiên giòn, giá trụng và rau thơm Trà Quế.",
        ingredients: [
          "Gạo thơm Quảng Nam ngâm nước tro củi tràm Cù Lao Chàm",
          "Nước giếng cổ Bá Lễ",
          "Thịt nạc vai ướp ngũ vị xá xíu",
          "Tóp mỡ / bánh tráng chiên giòn",
          "Rau đắng, cải non và húng quế Trà Quế",
        ],
        flavorCharacteristics:
          "Sợi mì săn dai nhẹ hương tro mộc, vị xá xíu mặn ngọt hài hòa, thanh mát nhờ rau sống địa phương và chút cay ấm của ớt tương Hội An.",
        localStory:
          "Người dân phố Hội truyền rằng chỉ có nước giếng cổ Bá Lễ hòa cùng tro củi tràm từ Cù Lao Chàm mới tạo nên độ dai giòn và sắc vàng hổ phách chuẩn vị cho sợi cao lầu.",
        culturalSignificance:
          "Phản ánh lịch sử giao thương Việt – Hoa – Nhật của thương cảng Hội An xưa, trở thành biểu tượng ẩm thực không thể tách rời của phố cổ.",
        mapsQuery: "Cao lầu Phố cổ Hội An, Quảng Nam",
        imageUrl: "/images/immersive/cuisine/cao-lau.webp",
        attribution: "Alpha · Wikimedia Commons",
        license: "CC BY-SA 2.0",
      },
      {
        id: "banh-mi-hoi-an",
        name: "Bánh mì Hội An",
        tagline: "Vỏ giòn rụm hai đầu nhọn, nhân thịt xíu & sốt thảo mộc",
        locationLabel: "Đường Phan Chu Trinh & Trần Phú, Hội An",
        description:
          "Ổ bánh mì nướng than hồng có lớp vỏ mỏng giòn tan, bên trong đầy đặn pate gan thủ công, thịt xíu, chả lụa, đồ chua và nước sốt gia truyền.",
        ingredients: [
          "Bánh mì vỏ mỏng nướng giòn",
          "Pate gan béo mịn",
          "Thịt xá xíu & chả bò",
          "Đu đủ cà rốt ngâm chua",
          "Rau mùi, dưa leo và tương ớt xào Hội An",
        ],
        flavorCharacteristics:
          "Giòn rụm bên ngoài, mềm béo đậm đà bên trong, cân bằng giữa vị chua thanh của đồ muối và vị cay nồng đặc trưng của tương ớt phố Hội.",
        localStory:
          "Từ gánh hàng rong phục vụ người dân chợ sớm, bánh mì Hội An được nâng tầm nhờ công thức tự làm toàn bộ pate, bơ trứng và nước xốt thịt nướng riêng của mỗi tiệm gia truyền.",
        culturalSignificance:
          "Minh chứng cho khả năng sáng tạo ẩm thực đường phố Việt Nam khi tiếp biến ổ bánh mì Pháp thành tinh hoa địa phương được bạn bè quốc tế yêu mến.",
        mapsQuery: "Bánh mì Hội An, Quảng Nam",
        imageUrl: "/images/immersive/cuisine/banh-mi-hoi-an.webp",
        attribution: "Hồ Trọng Ba · Wikimedia Commons",
        license: "CC BY-SA 4.0",
      },
      {
        id: "mi-quang-hoi-an",
        name: "Mì Quảng",
        tagline: "Sợi mì gạo thoa dầu nén, nước nhân đậm đà xứ Quảng",
        locationLabel: "Chợ Hội An & khu ẩm thực đường Thái Phiên",
        description:
          "Mì Quảng ăn theo kiểu 'ít nước nhiều nhân', sợi mì bản rộng mềm mượt phủ tôm, thịt heo, trứng cút, đậu phộng rang và bánh tráng mè nướng.",
        ingredients: [
          "Bột gạo xay mịn tráng lá thoa dầu phộng khử củ nén",
          "Tôm sông, thịt ba chỉ hoặc gà ta",
          "Nghệ tươi & hạt điều tạo màu",
          "Đậu phộng rang giã dập & bánh tráng nướng",
          "Rau sống bắp chuối bào, cải non",
        ],
        flavorCharacteristics:
          "Béo bùi mùi dầu phộng và củ nén phi thơm, nước nhân sóng sánh đậm vị nghệ, giòn tan khi bẻ thêm miếng bánh tráng nướng.",
        localStory:
          "Trong mọi dịp giỗ chạp, sum họp hay buổi sáng bình dị ở Quảng Nam, tô mì Quảng luôn là món ăn gắn kết gia đình từ nông thôn đến phố thị.",
        culturalSignificance:
          "Tri thức dân gian chế biến Mì Quảng đã được công nhận là Di sản văn hóa phi vật thể quốc gia, đại diện cho cốt cách hào sảng của người dân xứ Quảng.",
        mapsQuery: "Mì Quảng Chợ Hội An, Quảng Nam",
        imageUrl: "/images/immersive/cuisine/mi-quang.webp",
        attribution: "Jpatokal · Wikimedia Commons",
        license: "CC BY-SA 4.0",
      },
    ],
    cultureItems: [
      {
        id: "chua-cau-hoi-an",
        category: "Di tích lịch sử",
        title: "Chùa Cầu (Lai Viễn Kiều)",
        associatedDestination: "Phố cổ Hội An, Quảng Nam",
        description:
          "Cây cầu gỗ có mái che dài khoảng 18 m bắc qua nhánh sông nhỏ nối hai tuyến phố cổ Trần Phú và Nguyễn Thị Minh Khai, do cộng đồng thương nhân Nhật Bản góp công xây dựng từ đầu thế kỷ XVII.",
        culturalSignificance:
          "Bên trong cầu thờ Bắc Đế Trấn Vũ cầu bình an cho cư dân thương cảng, trở thành biểu tượng kiến trúc giao lưu văn hóa Nhật – Việt – Hoa độc nhất tại Việt Nam.",
        mapsQuery: "Chùa Cầu Hội An, Quảng Nam",
        imageUrl: "/images/immersive/monuments/chua-cau-hoi-an.webp",
        attribution: "Dalbéra Jean-Pierre · Wikimedia Commons",
        license: "CC BY 1.0",
      },
      {
        id: "hoi-an-lanterns",
        category: "Nghề thủ công & Lễ hội",
        title: "Đèn lồng lụa & Đêm rằm phố cổ",
        associatedDestination: "Phố cổ Hội An, Quảng Nam",
        description:
          "Mỗi dịp rằm âm lịch hàng tháng, khu phố cổ tắt đèn điện để thắp sáng hàng nghìn chiếc đèn lồng khung tre bọc lụa tơ tằm thủ công và thả hoa đăng trên sông Hoài.",
        culturalSignificance:
          "Gìn giữ nghề vót tre uốn khung, dán lụa truyền thống hơn 400 năm và lan tỏa thông điệp sống an hòa, trân trọng di sản cộng đồng.",
        mapsQuery: "Làng nghề đèn lồng Hội An, Quảng Nam",
        imageUrl: "/images/immersive/culture/hoi-an-lanterns.webp",
        attribution: "viajar24h.com · Wikimedia Commons",
        license: "CC BY 2.0",
      },
      {
        id: "thanh-dia-my-son",
        category: "Kiến trúc cổ",
        title: "Thánh địa Mỹ Sơn & Di sản xứ Quảng",
        associatedDestination: "Duy Xuyên, Quảng Nam (cách Hội An 40 km)",
        description:
          "Quần thể hơn 70 đền tháp Chăm Pa bằng gạch nung xây dựng từ thế kỷ IV đến XIII nằm ẩn mình trong thung lũng núi Chúa linh thiêng.",
        culturalSignificance:
          "Di sản Văn hóa Thế giới UNESCO minh chứng cho kỹ thuật ghép gạch không vữa và nghệ thuật điêu khắc sa thạch tinh xảo của vương quốc Chăm Pa cổ.",
        mapsQuery: "Thánh địa Mỹ Sơn, Duy Xuyên, Quảng Nam",
        imageUrl: "/images/immersive/monuments/thanh-dia-my-son.webp",
        attribution: "Chainwit. · Wikimedia Commons",
        license: "CC BY 4.0",
      },
    ],
  },
  {
    id: "hue",
    name: "Huế",
    province: "Thừa Thiên Huế",
    regionLabel: "Miền Trung",
    englishSubtitle: "IMPERIAL CITADEL & PERFUME RIVER",
    coordinatesLabel: "16.4637° N · 107.5909° E",
    editorialHeadline: "Kinh đô cổ trầm mặc bên dòng Hương Giang",
    shortHook:
      "Khám phá Hoàng thành triều Nguyễn, hệ thống lăng tẩm hài hòa sơn thủy, tà áo dài tím thanh lịch và nghệ thuật ẩm thực cung đình – dân gian tinh tế.",
    story:
      "Là kinh đô của triều Nguyễn (1802–1945), Huế hội tụ quần thể di tích Cố đô được UNESCO vinh danh cùng Nhã nhạc cung đình. Từ Ngọ Môn uy nghiêm đến những ngôi nhà vườn Kim Long xanh mát, mọi không gian ở Huế đều phản ánh triết lý cân bằng giữa kiến trúc và thiên nhiên.",
    accentColor: "#6d28d9",
    heroDesktopUrl: "/images/immersive/destinations/hue-hero-desktop.webp",
    heroMobileUrl: "/images/immersive/destinations/hue-hero-mobile.webp",
    midgroundUrl: "/images/immersive/destinations/hue-midground.webp",
    depthMapUrl: "/images/immersive/destinations/hue-depth.webp",
    heroAttribution: "CEphoto, Uwe Aranas · Wikimedia Commons",
    heroLicense: "CC BY-SA 3.0",
    heroSourceUrl: "https://commons.wikimedia.org/",
    mapsDestination: "Đại Nội Huế, Thừa Thiên Huế, Việt Nam",
    placeKeywords: ["huế", "hue", "đại nội", "dai noi", "khải định", "tự đức", "sông hương", "chùa thiên mụ"],
    aiItineraryPrompt:
      "Hãy lập lịch trình 2 ngày tại cố đô Huế tham quan Đại Nội, Lăng Tự Đức, Lăng Khải Định, chùa Thiên Mụ, ngắm hoàng hôn sông Hương và thưởng thức Bún bò Huế, Cơm hến, Bánh bèo.",
    dishes: [
      {
        id: "bun-bo-hue",
        name: "Bún bò Huế",
        tagline: "Nước dùng xương ninh hòa quyện sả tươi & mắm ruốc",
        locationLabel: "Khu vực Chợ Đông Ba & đường Lý Thường Kiệt, Huế",
        description:
          "Tô bún sợi tròn dày chan nước dùng trong sắc đỏ cam nhẹ của ớt sa tế, đi kèm bắp bò thái lát, giò heo, chả cua và tiết luộc.",
        ingredients: [
          "Xương ống bò và chân giò heo ninh nhiều giờ",
          "Mắm ruốc Huế lọc kỹ & sả cây đập dập",
          "Bắp bò hoa, chả cua quết tay",
          "Sa tế ớt khô, hành tím phi",
          "Hoa chuối thái rối, rau muống chẻ và rau thơm",
        ],
        flavorCharacteristics:
          "Đậm đà vị ngọt xương thịt, dậy mùi thơm đặc trưng của sả và mắm ruốc nhưng thanh thoát, cay nồng ấm bụng.",
        localStory:
          "Bắt nguồn từ làng bún Vân Cù, bún bò Huế theo chân người dân cố đô đi khắp mọi miền, nhưng tại Huế tô bún luôn giữ kích cỡ vừa vặn để thực khách còn thưởng thức thêm nhiều thức quà vặt khác.",
        culturalSignificance:
          "Thể hiện tính chuẩn mực và cầu kỳ trong cách nêm nếm gia vị của người Huế, kết hợp hài hòa giữa ẩm thực bình dân và kỹ thuật chế biến cung đình.",
        mapsQuery: "Bún bò Huế, Thành phố Huế",
        imageUrl: "/images/immersive/cuisine/bun-bo-hue.webp",
        attribution: "Kham Tran · Wikimedia Commons",
        license: "CC BY 3.0",
      },
      {
        id: "com-hen-hue",
        name: "Cơm hến Huế",
        tagline: "Hương vị Cồn Hến với nước hến nóng & mười hai thức gia vị",
        locationLabel: "Cồn Hến & đường Trương Định, Huế",
        description:
          "Cơm trắng để nguội trộn cùng thịt hến xào sả, tóp mỡ, đậu phộng rang, dọc mùng thái mỏng, khế chua, rau thơm và chan bát nước luộc hến nóng hổi.",
        ingredients: [
          "Hến nhỏ đánh bắt từ sông Hương vùng Cồn Hến",
          "Cơm gạo dẻo để nguội tơi hạt",
          "Mắm ruốc, gừng giã, ớt chưng cay nồng",
          "Bạc hà (dọc mùng), bắp chuối, khế chua, rau răm",
          "Đậu phộng rang & da heo chiên giòn",
        ],
        flavorCharacteristics:
          "Sự đối lập thú vị giữa cơm nguội và nước hến nóng, hòa quyện đủ vị mặn, ngọt, chua, cay, giòn bùi trong một bát cơm dân dã.",
        localStory:
          "Tương truyền món cơm hến gắn với người dân nghèo sống trên cù lao Cồn Hến giữa sông Hương, dần trở thành đặc sản tinh túy từng được tiến cung vào dịp lễ tết.",
        culturalSignificance:
          "Biểu trưng cho triết lý ẩm thực Huế: từ những nguyên liệu giản dị nhất vẫn có thể phối trộn nên bản giao hưởng hương vị tinh tế.",
        mapsQuery: "Cơm hến Cồn Hến, Huế",
        imageUrl: "/images/immersive/cuisine/com-hen-hue.webp",
        attribution: "Tonbi ko · Wikimedia Commons",
        license: "CC BY-SA 3.0",
      },
      {
        id: "banh-beo-hue",
        name: "Bánh bèo Huế",
        tagline: "Chén bánh gạo mềm mịn rắc tôm chấy & da heo giòn",
        locationLabel: "Đường Nguyễn Bỉnh Khiêm & Chợ Đông Ba, Huế",
        description:
          "Những chén bánh bèo nhỏ xíu hấp từ bột gạo tẻ có xoáy đồng tiền ở giữa, phủ tôm đất giã bông cháy vàng, mỡ hành và da heo chiên giòn.",
        ingredients: [
          "Bột gạo tẻ ngâm xay mịn",
          "Tôm đất đầm phá Tam Giang làm tôm chấy",
          "Da heo phơi nắng chiên phồng giòn",
          "Hành lá phi dầu & ớt xanh dầm",
          "Nước mắm ngọt nấu từ nước luộc tôm",
        ],
        flavorCharacteristics:
          "Mềm mướt tan nhẹ đầu lưỡi, ngọt thanh vị tôm chấy, giòn rụm tóp mỡ và đậm đà nước chấm pha vừa độ ngọt cay.",
        localStory:
          "Trước đây bánh bèo thường theo gánh hàng rong len lỏi qua các con ngõ nhỏ thành nội mỗi buổi xế chiều; nay người Huế vẫn giữ thói quen ăn từng mâm 10 chén cùng bạn bè.",
        culturalSignificance:
          "Nằm trong hệ thống bánh dân gian xứ Huế (bèo – nậm – lọc), phản ánh đức tính khéo léo, tỉ mỉ trong nếp nhà của phụ nữ cố đô.",
        mapsQuery: "Bánh bèo Huế, Thành phố Huế",
        imageUrl: "/images/immersive/cuisine/banh-beo-hue.webp",
        attribution: "Ron Diggity · Wikimedia Commons",
        license: "CC BY-SA 2.0",
      },
    ],
    cultureItems: [
      {
        id: "hue-ao-dai",
        category: "Trang phục truyền thống",
        title: "Áo dài truyền thống xứ Huế",
        associatedDestination: "Cố đô Huế, Thừa Thiên Huế",
        description:
          "Từ chiếc áo dài ngũ thân lập lĩnh thời chúa Nguyễn Phúc Khoát đến tà áo dài tím thướt tha của nữ sinh Đồng Khánh, áo dài gắn bó sâu sắc với nhịp sống và diện mạo văn hóa Huế.",
        culturalSignificance:
          "Thể hiện vẻ đẹp kín đáo, trang nhã và ý thức tôn vinh bản sắc Việt; hiện Huế đang phát triển đề án 'Huế – Kinh đô Áo dài' nhằm phục hưng nghề may đo áo ngũ thân truyền thống.",
        mapsQuery: "Bảo tàng Áo dài / Phố cổ Huế, Thừa Thiên Huế",
        imageUrl: "/images/immersive/culture/hue-ao-dai.webp",
        attribution: "Daderot · Wikimedia Commons",
        license: "CC0",
      },
      {
        id: "lang-khai-dinh-hue",
        category: "Di tích lịch sử",
        title: "Hoàng thành Đại Nội & Lăng Khải Định",
        associatedDestination: "Thủy Bằng, Hương Thủy, Thừa Thiên Huế",
        description:
          "Ứng Lăng (Lăng Khải Định) tọa lạc trên triền núi Châu Chữ, nổi bật với nghệ thuật khảm sành sứ, thủy tinh nhiều màu tinh xảo kết hợp cùng quần thể Đại Nội triều Nguyễn.",
        culturalSignificance:
          "Di sản Thế giới UNESCO ghi dấu giai đoạn giao thoa độc đáo giữa kiến trúc truyền thống Việt Nam và mỹ thuật Á – Âu đầu thế kỷ XX.",
        mapsQuery: "Lăng Khải Định, Thừa Thiên Huế",
        imageUrl: "/images/immersive/monuments/lang-khai-dinh-hue.webp",
        attribution: "NKSTTSSHNVN · Wikimedia Commons",
        license: "CC BY-SA 4.0",
      },
      {
        id: "lang-tu-duc-hue",
        category: "Kiến trúc cổ",
        title: "Kiến trúc Khiêm Lăng (Lăng Tự Đức) & Nhã nhạc cung đình",
        associatedDestination: "Phường Thủy Xuân, Thành phố Huế",
        description:
          "Khiêm Lăng được quy hoạch như một công viên rộng lớn với hồ Lưu Khiêm, Xung Khiêm Tạ bằng gỗ lim soi bóng bên đồi thông tĩnh lặng.",
        culturalSignificance:
          "Đỉnh cao của nghệ thuật kiến trúc cảnh quan phong thủy nhà Nguyễn, hòa quyện cùng di sản Nhã nhạc cung đình Huế được UNESCO công nhận.",
        mapsQuery: "Lăng Tự Đức, Thành phố Huế",
        imageUrl: "/images/immersive/monuments/lang-tu-duc-hue.webp",
        attribution: "Wikimedia Commons",
        license: "Public domain",
      },
    ],
  },
  {
    id: "ha-giang",
    name: "Hà Giang",
    province: "Hà Giang",
    regionLabel: "Miền Bắc",
    englishSubtitle: "DONG VAN KARST PLATEAU",
    coordinatesLabel: "23.2747° N · 105.4150° E",
    editorialHeadline: "Cao nguyên đá tai mèo & Con đường Hạnh Phúc",
    shortHook:
      "Chinh phục đèo Mã Pí Lèng nhìn xuống dòng Nho Quế xanh ngọc, hòa mình vào sắc chàm thổ cẩm chợ phiên Phố Cáo và hương vị ẩm thực vùng biên viễn.",
    story:
      "Công viên Địa chất Toàn cầu Cao nguyên đá Đồng Văn trải rộng qua bốn huyện vùng cao Quản Bạ, Yên Minh, Đồng Văn và Mèo Vạc. Đây là mái nhà chung của đồng bào H'Mông, Dao, Tày, Lô Lô, Giáy với kỹ thuật canh tác nương đá độc đáo và kiến trúc nhà trình tường vững chãi giữa mây núi.",
    accentColor: "#0f766e",
    heroDesktopUrl: "/images/immersive/destinations/ha-giang-hero-desktop.webp",
    heroMobileUrl: "/images/immersive/destinations/ha-giang-hero-mobile.webp",
    midgroundUrl: "/images/immersive/destinations/ha-giang-midground.webp",
    depthMapUrl: "/images/immersive/destinations/ha-giang-depth.webp",
    heroAttribution: "Khánh Hmoong · Wikimedia Commons",
    heroLicense: "CC BY 2.0",
    heroSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Ma_Pi_Leng_Pass_winding_road_Ha_Giang_Vietnam.jpg",
    mapsDestination: "Đèo Mã Pí Lèng, Mèo Vạc, Hà Giang, Việt Nam",
    placeKeywords: ["hà giang", "ha giang", "đồng văn", "dong van", "mã pí lèng", "nho quế", "mèo vạc", "lũng cú"],
    aiItineraryPrompt:
      "Hãy thiết kế hành trình 3 ngày 2 đêm khám phá Hà Giang qua Quản Bạ, Dinh thự họ Vương, Phố cổ Đồng Văn, Đèo Mã Pí Lèng, sông Nho Quế và trải nghiệm chợ phiên, Thắng cố, Mèn mén, Xôi ngũ sắc.",
    dishes: [
      {
        id: "thang-co-ha-giang",
        name: "Thắng cố vùng cao",
        tagline: "Nồi chảo gang nghi ngút khói giữa chợ phiên sương sớm",
        locationLabel: "Chợ phiên Đồng Văn & Mèo Vạc, Hà Giang",
        description:
          "Món canh hầm truyền thống của người H'Mông nấu trong chảo lớn trên bếp củi cùng hơn mười loại thảo mộc núi rừng như thảo quả, hoa hồi, quế chi và hạt dổi.",
        ingredients: [
          "Thịt và ngũ tạng bò hoặc ngựa làm sạch kỹ",
          "Thảo quả, đại hồi, quế chi, hạt dổi nướng thơm",
          "Sả, gừng núi và lá chanh thái nhỏ",
          "Măng chua hoặc rau cải mèo nhúng kèm",
          "Ớt mường khương & muối chẩm gia truyền",
        ],
        flavorCharacteristics:
          "Hương thảo mộc ấm nồng lan tỏa, nước dùng đậm vị ngọt thịt, rất hợp thưởng thức trong tiết trời se lạnh vùng cao.",
        localStory:
          "Mỗi phiên chợ cuối tuần ở Đồng Văn hay Bắc Hà, chảo thắng cố bốc khói là điểm hẹn để bà con các bản xa ngồi quây quần sưởi ấm, trò chuyện sau cả tuần lao động trên nương đá.",
        culturalSignificance:
          "Là nét sinh hoạt cộng đồng bền chặt của cư dân vùng cao phía Bắc, phản ánh nghệ thuật sử dụng gia vị bản địa thích nghi với khí hậu núi đá.",
        mapsQuery: "Chợ Đồng Văn, Hà Giang",
        imageUrl: "/images/immersive/cuisine/thang-co-ha-giang.webp",
        attribution: "Zennysmile · Wikimedia Commons",
        license: "CC BY-SA 4.0",
      },
      {
        id: "men-men-ha-giang",
        name: "Mèn mén ngô nương",
        tagline: "Hạt ngô tẻ đồ hai lửa tơi xốp, thơm ngọt vị núi đá",
        locationLabel: "Đồng Văn, Yên Minh & Mèo Vạc, Hà Giang",
        description:
          "Món ăn truyền thống làm từ hạt ngô tẻ trồng trên hốc đá, đem phơi khô, xay bằng cối đá rồi đồ hai lần trong chõ gỗ cho đến khi chín dẻo và tơi mịn.",
        ingredients: [
          "Ngô tẻ bản địa hạt chắc vàng óng",
          "Nước suối nguồn sạch trộn ẩm bột ngô",
          "Chõ gỗ thủ công đun trên bếp củi",
          "Thường dùng kèm canh rau cải mèo hoặc đậu xị",
        ],
        flavorCharacteristics:
          "Thơm nồng mùi bắp chín tự nhiên, bùi ngọt hậu vị, ăn càng nhai kỹ càng cảm nhận vị thanh lành của cây ngô vùng cao.",
        localStory:
          "Trên cao nguyên đá thiếu đất ruộng lúa nước, hạt ngô nương được đồng bào H'Mông trân quý gọi là lương thực nuôi sống bao thế hệ, gắn với sự kiên cường bám trụ nơi biên cương.",
        culturalSignificance:
          "Biểu tượng của văn hóa nông nghiệp hốc đá độc đáo tại Cao nguyên đá Đồng Văn, thể hiện sự sáng tạo thích ứng thiên nhiên khắc nghiệt.",
        mapsQuery: "Phố cổ Đồng Văn, Hà Giang",
        imageUrl: "/images/immersive/cuisine/men-men-ha-giang.webp",
        attribution: "Phucphuc55055 · Wikimedia Commons",
        license: "CC BY-SA 4.0",
      },
      {
        id: "xoi-ngu-sac-ha-giang",
        name: "Xôi ngũ sắc Hà Giang",
        tagline: "Năm sắc màu từ lá rừng gói trọn triết lý ngũ hành",
        locationLabel: "Các bản Tày, Nùng tại Quản Bạ & Hoàng Su Phì, Hà Giang",
        description:
          "Xôi nếp nương dẻo thơm được nhuộm hoàn toàn bằng thảo mộc tự nhiên gồm lá cẩm, nghệ vàng, gấc chín, lá dứa hoặc tro rơm nếp tạo nên năm sắc trắng – đỏ – vàng – xanh – tím.",
        ingredients: [
          "Gạo nếp nương hạt tròn mẩy",
          "Lá cẩm tím, quả gấc đỏ, củ nghệ tươi",
          "Lá gừng hoặc lá dứa xanh",
          "Muối vừng rang & thịt lợn bản treo gác bếp",
        ],
        flavorCharacteristics:
          "Hạt xôi bóng mượt, dẻo thơm tự nhiên mùi nếp mới quyện hương thảo mộc thanh nhẹ, ăn kèm muối vừng bùi béo.",
        localStory:
          "Vào dịp lễ hội Lồng Tồng, Tết cổ truyền hay đón khách quý, người phụ nữ Tày, Nùng dậy từ tinh mơ ngâm gạo với nước lá rừng để dâng lên mâm cỗ đầy sắc màu may mắn.",
        culturalSignificance:
          "Gửi gắm ước vọng hòa hợp thiên địa, mưa thuận gió hòa và tình đoàn kết gắn bó giữa các dân tộc anh em nơi địa đầu Tổ quốc.",
        mapsQuery: "Quản Bạ, Hà Giang",
        imageUrl: "/images/immersive/cuisine/xoi-ngu-sac-ha-giang.webp",
        attribution: "Khương Việt Hà · Wikimedia Commons",
        license: "Public domain",
      },
    ],
    cultureItems: [
      {
        id: "ha-giang-clothing",
        category: "Trang phục truyền thống",
        title: "Trang phục thổ cẩm H'Mông, Dao, Tày tại chợ phiên Phố Cáo",
        associatedDestination: "Phố Cáo & Đồng Văn, Hà Giang",
        description:
          "Trang phục dệt lanh nhuộm chàm kết hợp kỹ thuật vẽ sáp ong và thêu tay hoa văn hình học rực rỡ của đồng bào H'Mông Hoa, Dao Đỏ, Lô Lô hội tụ mỗi sáng chợ phiên.",
        culturalSignificance:
          "Mỗi đường kim mũi chỉ trên váy áo là di sản tri thức truyền đời qua nhiều thế hệ phụ nữ vùng cao, giúp nhận diện nguồn cội tộc người và gìn giữ nghề trồng lanh dệt vải bản địa.",
        mapsQuery: "Chợ Phố Cáo, Đồng Văn, Hà Giang",
        imageUrl: "/images/immersive/culture/ha-giang-clothing.webp",
        attribution: "BacLuong · Wikimedia Commons",
        license: "Public domain",
      },
      {
        id: "dinh-ho-vuong-ha-giang",
        category: "Di tích lịch sử",
        title: "Dinh thự họ Vương & Kiến trúc trình tường đá Đồng Văn",
        associatedDestination: "Xã Sà Phìn, Đồng Văn, Hà Giang",
        description:
          "Khu dinh thự xây dựng đầu thế kỷ XX giữa thung lũng Sà Phìn bằng đá xanh, gỗ thông và ngói âm dương, với tường đất trình dày giữ ấm mùa đông và mát dịu mùa hè.",
        culturalSignificance:
          "Di tích kiến trúc nghệ thuật cấp quốc gia gắn với lịch sử dòng họ Vương tại vùng cao nguyên đá và sự giao thoa kỹ thuật xây dựng bản địa vùng biên viễn.",
        mapsQuery: "Dinh thự họ Vương, Sà Phìn, Đồng Văn, Hà Giang",
        imageUrl: "/images/immersive/monuments/dinh-ho-vuong-ha-giang.webp",
        attribution: "Khánh Hmoong · Wikimedia Commons",
        license: "CC BY 2.0",
      },
    ],
  },
  {
    id: "ha-long",
    name: "Hạ Long",
    province: "Quảng Ninh",
    regionLabel: "Miền Bắc",
    englishSubtitle: "LIMESTONE KARST & EMERALD BAY",
    coordinatesLabel: "20.9101° N · 107.1839° E",
    editorialHeadline: "Nghìn đảo đá vôi soi bóng giữa vịnh ngọc bích",
    shortHook:
      "Ngắm toàn cảnh Vịnh Hạ Long từ đỉnh đảo Ti Tốp, tìm hiểu đời sống ngư dân làng chài Cửa Vạn và thưởng thức đặc sản chả mực giã tay trứ danh.",
    story:
      "Với gần hai nghìn hòn đảo đá vôi lớn nhỏ hình thành qua hàng trăm triệu năm kiến tạo địa chất, Vịnh Hạ Long là Di sản Thiên nhiên Thế giới được UNESCO hai lần công nhận. Bên cạnh hang động kỳ vĩ như Sửng Sốt, Thiên Cung, vùng vịnh còn lưu giữ ký ức văn hóa biển lâu đời của các làng chài cổ.",
    accentColor: "#087fba",
    heroDesktopUrl: "/images/immersive/destinations/ha-long-hero-desktop.webp",
    heroMobileUrl: "/images/immersive/destinations/ha-long-hero-mobile.webp",
    midgroundUrl: "/images/immersive/destinations/ha-long-midground.webp",
    depthMapUrl: "/images/immersive/destinations/ha-long-depth.webp",
    heroAttribution: "Jakub Hałun · Wikimedia Commons",
    heroLicense: "CC BY 4.0",
    heroSourceUrl:
      "https://commons.wikimedia.org/wiki/File:View_of_sea_from_Titov_Island,_Ha_Long_Bay,_Vietnam,_20240128_1337_3732.jpg",
    mapsDestination: "Vịnh Hạ Long, Quảng Ninh, Việt Nam",
    placeKeywords: ["hạ long", "ha long", "ti tốp", "ti top", "cửa vạn", "quảng ninh", "sửng sốt"],
    aiItineraryPrompt:
      "Hãy lập lịch trình 2 ngày 1 đêm khám phá Vịnh Hạ Long (Quảng Ninh) gồm đảo Ti Tốp, hang Sửng Sốt, làng chài Cửa Vạn, Bảo tàng Quảng Ninh và thưởng thức Chả mực giã tay, hải sản vịnh.",
    dishes: [
      {
        id: "cha-muc-ha-long",
        name: "Chả mực giã tay Hạ Long",
        tagline: "Mực mai tươi giã cối đá, chiên vàng giòn sần sật",
        locationLabel: "Chợ Hạ Long I & khu vực Hòn Gai, Quảng Ninh",
        description:
          "Chả mực Hạ Long được chế biến từ mực mai tươi đánh bắt tại vùng biển Quảng Ninh, giã hoàn toàn bằng tay trong cối đá rồi nặn miếng vừa ăn chiên ngập dầu.",
        ingredients: [
          "Mực mai tươi dày thịt vùng biển Hạ Long",
          "Thịt ba chỉ & mỡ phần cắt hạt lựu giữ độ béo",
          "Nước mắm cốt Cái Rồng, tiêu sọ giã dập",
          "Hành tím & tỏi băm nhuyễn",
        ],
        flavorCharacteristics:
          "Vị ngọt tự nhiên của mực biển tươi, độ giòn sần sật đặc trưng không thể thay thế bằng máy xay, thơm dậy mùi nước mắm và tiêu bắc.",
        localStory:
          "Từ sáng sớm tại các sạp chợ Hòn Gai, tiếng chày giã mực nhịp nhàng đã trở thành âm thanh quen thuộc. Bí quyết giã tay giúp các thớ thịt mực kết dính tự nhiên mà vẫn giữ được độ dai giòn.",
        culturalSignificance:
          "Được công nhận là một trong những đặc sản tiêu biểu của ẩm thực biển Việt Nam, gắn liền với thương hiệu du lịch đất mỏ Quảng Ninh.",
        mapsQuery: "Chợ Hạ Long 1, Hòn Gai, Quảng Ninh",
        imageUrl: "/images/immersive/cuisine/cha-muc-ha-long.webp",
        attribution: "Phương Huy · Wikimedia Commons",
        license: "CC0",
      },
    ],
    cultureItems: [
      {
        id: "ha-long-village",
        category: "Nghề thủ công & Lễ hội",
        title: "Làng chài nổi Cửa Vạn & Đời sống ngư dân vịnh",
        associatedDestination: "Vịnh Hạ Long, Quảng Ninh",
        description:
          "Nằm nép mình giữa những vách núi đá vôi êm ả của vịnh Hạ Long, Cửa Vạn là nơi bảo tồn không gian nhà bè, nghề đan lưới, câu mực và hát giao duyên trên biển.",
        culturalSignificance:
          "Lưu giữ ký ức sinh kế sông nước lâu đời của cộng đồng cư dân vịnh biển trước khi chuyển dịch sang mô hình bảo tồn di sản và du lịch sinh thái bền vững.",
        mapsQuery: "Làng chài Cửa Vạn, Vịnh Hạ Long, Quảng Ninh",
        imageUrl: "/images/immersive/culture/ha-long-village.webp",
        attribution: "David Stanley · Wikimedia Commons",
        license: "CC BY 4.0",
      },
      {
        id: "ha-long-karst-heritage",
        category: "Di tích lịch sử",
        title: "Đảo Ti Tốp & Quần thể đá vôi Di sản Thế giới",
        associatedDestination: "Vịnh Hạ Long, Quảng Ninh",
        description:
          "Hòn đảo nhỏ mang tên nhà du hành vũ trụ Gherman Titov sau chuyến thăm cùng Chủ tịch Hồ Chí Minh năm 1962, sở hữu bãi cát hình vầng trăng khuyết và đỉnh quan sát 360 độ toàn vịnh.",
        culturalSignificance:
          "Ghi dấu cột mốc lịch sử đối ngoại và là điểm ngắm cảnh biểu tượng giúp du khách cảm nhận trọn vẹn quy mô địa chất karst ngập nước kỳ vĩ của Hạ Long.",
        mapsQuery: "Đảo Ti Tốp, Vịnh Hạ Long, Quảng Ninh",
        imageUrl: "/images/immersive/destinations/ha-long-midground.webp",
        attribution: "Jakub Hałun · Wikimedia Commons",
        license: "CC BY 4.0",
      },
    ],
  },
  {
    id: "da-nang",
    name: "Đà Nẵng",
    province: "Đà Nẵng",
    regionLabel: "Miền Trung",
    englishSubtitle: "COASTAL BRIDGES & MARBLE PEAKS",
    coordinatesLabel: "16.0544° N · 108.2022° E",
    editorialHeadline: "Thành phố của những cây cầu & non nước Ngũ Hành",
    shortHook:
      "Kết nối nhịp sống biển hiện đại bên sông Hàn với năm ngọn núi đá cẩm thạch Ngũ Hành Sơn, Bà Nà trên mây và hương vị ẩm thực miền Trung phóng khoáng.",
    story:
      "Nằm tại trung tâm dải đất miền Trung, Đà Nẵng giao hòa giữa bãi biển Mỹ Khê trải dài, bán đảo Sơn Trà xanh thẳm, danh thắng Ngũ Hành Sơn linh thiêng và những công trình kiến trúc mang tính biểu tượng như Cầu Rồng, Cầu Vàng.",
    accentColor: "#0284c7",
    heroDesktopUrl: "/images/immersive/destinations/da-nang-hero-desktop.webp",
    heroMobileUrl: "/images/immersive/destinations/da-nang-hero-mobile.webp",
    midgroundUrl: "/images/immersive/destinations/da-nang-midground.webp",
    depthMapUrl: "/images/immersive/destinations/da-nang-depth.webp",
    heroAttribution: "Somerset999 · Wikimedia Commons",
    heroLicense: "CC BY-SA 4.0",
    heroSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Dragon_Bridge,_Da_Nang_during_day_-_20230819_(cropped).jpg",
    mapsDestination: "Cầu Rồng, Đà Nẵng, Việt Nam",
    placeKeywords: ["đà nẵng", "da nang", "cầu rồng", "cau rong", "bà nà", "cầu vàng", "ngũ hành sơn", "sơn trà", "mỹ khê"],
    aiItineraryPrompt:
      "Hãy lập lịch trình 2 ngày khám phá Đà Nẵng gồm Ngũ Hành Sơn, bán đảo Sơn Trà, Cầu Vàng Bà Nà Hills, dạo Cầu Rồng sông Hàn và thưởng thức Mì Quảng Đà Nẵng, Bánh xèo miền Trung.",
    dishes: [
      {
        id: "mi-quang-da-nang",
        name: "Mì Quảng Đà Nẵng",
        tagline: "Đậm vị tôm thịt, gà ta hoặc cá lóc đồng",
        locationLabel: "Chợ Cồn & quận Hải Châu, Đà Nẵng",
        description:
          "Phiên bản Mì Quảng sôi động của thành phố biển với nhiều biến tấu nhân như mì Quảng ếch, gà ta, tôm thịt hay cá lóc, ăn cùng rổ rau sống tươi giòn.",
        ingredients: [
          "Sợi mì gạo dẻo dày",
          "Thịt gà thả vườn, tôm đất hoặc cá lóc um nghệ",
          "Củ nén, hành tăm khử dầu phộng",
          "Trứng cút, đậu phộng rang & bánh tráng nướng",
          "Bắp chuối non, cải xanh và rau thơm",
        ],
        flavorCharacteristics:
          "Vị đậm đà, thơm nức hương nén phi dầu phộng, kết hợp độ giòn của bánh tráng và vị tươi mát của rau cải non.",
        localStory:
          "Tại Đà Nẵng, người dân có thể ăn mì Quảng vào bất cứ bữa nào trong ngày; các quán lâu năm vẫn giữ nồi nước nhân um liu riu để giữ trọn mùi nghệ và nén quê nhà.",
        culturalSignificance:
          "Là sợi dây kết nối văn hóa ẩm thực giữa vùng quê Quảng Nam và đô thị biển Đà Nẵng năng động.",
        mapsQuery: "Mì Quảng Chợ Cồn, Đà Nẵng",
        imageUrl: "/images/immersive/cuisine/mi-quang.webp",
        attribution: "Jpatokal · Wikimedia Commons",
        license: "CC BY-SA 4.0",
      },
      {
        id: "banh-xeo-da-nang",
        name: "Bánh xèo miền Trung",
        tagline: "Vỏ vàng giòn rụm cuốn bánh tráng & nước lèo gan đậu phộng",
        locationLabel: "Đường Hoàng Diệu & Chợ Cồn, Đà Nẵng",
        description:
          "Bánh xèo đổ khuôn nhỏ bằng bột gạo pha nghệ, nhân tôm tươi, thịt ba chỉ và giá đỗ, khi ăn cuốn cùng rau sống, bánh tráng mỏng và chấm nước lèo sánh bùi.",
        ingredients: [
          "Bột gạo xay ngâm nghệ tươi",
          "Tôm đất nguyên vỏ, thịt heo thái mỏng, giá đỗ",
          "Nem lụi nướng sả đi kèm",
          "Bánh tráng cuốn & dưa leo, chuối chát, khế chua",
          "Nước lèo nấu từ gan heo, thịt băm và đậu phộng xay",
        ],
        flavorCharacteristics:
          "Âm thanh giòn tan khi bẻ vỏ bánh hòa quyện cùng vị béo bùi đặc trưng của chén nước lèo ấm nóng và vị chát thanh của chuối xanh.",
        localStory:
          "Khác với bánh xèo miền Nam cỡ lớn, bánh xèo Đà Nẵng đổ chảo nhỏ để giữ độ giòn đều khắp mặt bánh khi bưng ra bàn vẫn còn nghi ngút khói.",
        culturalSignificance:
          "Thể hiện nét ẩm thực cộng đồng gần gũi — mọi người cùng ngồi quanh bếp than, tự tay cuốn từng cuốn bánh xèo nóng hổi.",
        mapsQuery: "Bánh xèo Đà Nẵng, Hải Châu",
        imageUrl: "/images/immersive/cuisine/banh-xeo-da-nang.webp",
        attribution: "Wikimedia Commons",
        license: "Public domain",
      },
    ],
    cultureItems: [
      {
        id: "ngu-hanh-son-da-nang",
        category: "Di tích lịch sử",
        title: "Danh thắng Ngũ Hành Sơn & Làng đá mỹ nghệ Non Nước",
        associatedDestination: "Quận Ngũ Hành Sơn, Đà Nẵng",
        description:
          "Năm ngọn núi đá vôi Kim, Mộc, Thủy, Hỏa, Thổ vươn lên bên bờ biển, lưu giữ hệ thống hang động Huyền Không, chùa Tam Thai cùng làng nghề điêu khắc đá hơn 300 năm tuổi.",
        culturalSignificance:
          "Di tích quốc gia đặc biệt kết hợp giữa giá trị tâm linh Phật giáo, văn bia Ma Nhai di sản tư liệu UNESCO và nghề thủ công chạm khắc đá truyền thống.",
        mapsQuery: "Danh thắng Ngũ Hành Sơn, Đà Nẵng",
        imageUrl: "/images/immersive/monuments/ngu-hanh-son-da-nang.webp",
        attribution: "Viethavvh · Wikimedia Commons",
        license: "Public domain",
      },
      {
        id: "cau-vang-da-nang",
        category: "Kiến trúc cổ",
        title: "Cầu Vàng Bà Nà & Kiến trúc Cầu Rồng bên sông Hàn",
        associatedDestination: "Hòa Vang & Hải Châu, Đà Nẵng",
        description:
          "Từ dáng rồng thời Lý vươn mình qua sông Hàn đến nhịp cầu uốn lượn nâng đỡ bởi đôi bàn tay đá rêu phong ở độ cao 1.414 m trên đỉnh Bà Nà.",
        culturalSignificance:
          "Khẳng định dấu ấn kiến trúc đương đại lấy cảm hứng từ hình tượng văn hóa Việt Nam, góp phần định vị Đà Nẵng trên bản đồ du lịch sáng tạo.",
        mapsQuery: "Cầu Vàng Bà Nà Hills, Đà Nẵng",
        imageUrl: "/images/immersive/monuments/cau-vang-da-nang.webp",
        attribution: "Ray in Manila · Wikimedia Commons",
        license: "CC BY 2.0",
      },
    ],
  },
  {
    id: "ninh-binh",
    name: "Ninh Bình",
    province: "Ninh Bình",
    regionLabel: "Miền Bắc",
    englishSubtitle: "ANCIENT CAPITAL & KARST WATERWAYS",
    coordinatesLabel: "20.2506° N · 105.9745° E",
    editorialHeadline: "Non nước Tràng An & Dấu ấn cố đô Hoa Lư nghìn năm",
    shortHook:
      "Lướt thuyền nan qua những hang xuyên thủy giữa thung lũng đá vôi Tràng An, viếng đền vua Đinh – vua Lê tại Hoa Lư và thưởng thức cơm cháy dê núi.",
    story:
      "Quần thể danh thắng Tràng An (Ninh Bình) là Di sản Văn hóa và Thiên nhiên Thế giới hỗn hợp đầu tiên của Việt Nam. Vùng đất này từng là kinh đô đầu tiên của nhà nước phong kiến tập quyền Đại Cồ Việt vào thế kỷ X dưới các triều Đinh, Tiền Lê và đầu triều Lý.",
    accentColor: "#15803d",
    heroDesktopUrl: "/images/immersive/destinations/ninh-binh-hero-desktop.webp",
    heroMobileUrl: "/images/immersive/destinations/ninh-binh-hero-mobile.webp",
    midgroundUrl: "/images/immersive/destinations/ninh-binh-midground.webp",
    depthMapUrl: "/images/immersive/destinations/ninh-binh-depth.webp",
    heroAttribution: "Wikimedia Commons",
    heroLicense: "CC BY 4.0",
    heroSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Vietnam,_Ninh_Binh,_Trang_An_Area.jpg",
    mapsDestination: "Quần thể danh thắng Tràng An, Ninh Bình, Việt Nam",
    placeKeywords: ["ninh bình", "ninh binh", "tràng an", "trang an", "hoa lư", "hoa lu", "tam cốc", "hang múa", "bái đính"],
    aiItineraryPrompt:
      "Hãy lập lịch trình 2 ngày 1 đêm khám phá Ninh Bình gồm tuyến đò Tràng An, Cố đô Hoa Lư, Hang Múa, chùa Bích Động và thưởng thức Cơm cháy Ninh Bình cùng đặc sản dê núi.",
    dishes: [
      {
        id: "com-chay-ninh-binh",
        name: "Cơm cháy Ninh Bình",
        tagline: "Gạo nếp ép phơi nắng chiên phồng ăn kèm xốt dê núi",
        locationLabel: "Khu vực Tràng An & Hoa Lư, Ninh Bình",
        description:
          "Những miếng cơm nếp cái hoa vàng ép mỏng, phơi nắng tự nhiên rồi chiên giòn xốp vàng ươm, thưởng thức cùng chà bông hoặc nước sốt thịt dê núi sánh đậm.",
        ingredients: [
          "Gạo nếp cái hoa vàng và gạo tẻ trộn theo tỷ lệ",
          "Mỡ hành phi thơm & ruốc thịt heo",
          "Nước sốt thịt dê núi xào cà chua, nấm hương",
          "Tiêu, gừng và rau thơm ăn kèm",
        ],
        flavorCharacteristics:
          "Giòn rụm tan xốp không ngấm dầu, quyện cùng vị béo đậm và thơm mùi gừng sả của nước sốt thịt dê núi.",
        localStory:
          "Tương truyền nghề làm cơm cháy ở Ninh Bình ra đời từ cuối thế kỷ XIX, tận dụng phần cơm cháy đáy nồi gang nấu bếp củi truyền thống để sáng tạo thành đặc sản nổi tiếng khắp cả nước.",
        culturalSignificance:
          "Gắn kết nghề trồng lúa vùng chiêm trũng đồng bằng Bắc Bộ với nghệ thuật ẩm thực cố đô Hoa Lư.",
        mapsQuery: "Đặc sản Cơm cháy Ninh Bình",
        imageUrl: "/images/immersive/cuisine/com-chay-ninh-binh.webp",
        attribution: "nguoicodo · Wikimedia Commons",
        license: "Public domain",
      },
    ],
    cultureItems: [
      {
        id: "hoa-lu-ninh-binh",
        category: "Di tích lịch sử",
        title: "Cố đô Hoa Lư & Đền vua Đinh – vua Lê",
        associatedDestination: "Trường Yên, Hoa Lư, Ninh Bình",
        description:
          "Quần thể di tích lưu giữ hai ngôi đền cổ xây dựng từ thế kỷ XVII trên nền cung điện kinh đô thế kỷ X, nổi bật với sập rồng đá nguyên khối và nghệ thuật chạm khắc gỗ tinh xảo.",
        culturalSignificance:
          "Nơi Đinh Bộ Lĩnh dẹp loạn 12 sứ quân, lập nên nhà nước Đại Cồ Việt năm 968 và Lê Hoàn kháng chiến bảo vệ nền độc lập dân tộc.",
        mapsQuery: "Cố đô Hoa Lư, Ninh Bình",
        imageUrl: "/images/immersive/monuments/hoa-lu-ninh-binh.webp",
        attribution: "Jakub Hałun · Wikimedia Commons",
        license: "CC BY 4.0",
      },
      {
        id: "trang-an-heritage",
        category: "Nghề thủ công & Lễ hội",
        title: "Nghề chèo đò Tràng An & Đời sống vùng chiêm trũng",
        associatedDestination: "Khu du lịch sinh thái Tràng An, Ninh Bình",
        description:
          "Hàng nghìn người dân địa phương gắn bó với con thuyền nan lướt nhẹ qua dòng sông Sào Khê trong vắt và các hang động ngập nước tự nhiên.",
        culturalSignificance:
          "Mô hình sinh kế cộng đồng mẫu mực trong bảo tồn Di sản Thế giới hỗn hợp, giữ gìn cảnh quan nguyên sơ và văn hóa ứng xử hiền hòa với thiên nhiên.",
        mapsQuery: "Bến thuyền Tràng An, Ninh Bình",
        imageUrl: "/images/immersive/destinations/ninh-binh-midground.webp",
        attribution: "Wikimedia Commons",
        license: "CC BY 4.0",
      },
    ],
  },
  {
    id: "sa-pa",
    name: "Sa Pa",
    province: "Lào Cai",
    regionLabel: "Miền Bắc",
    englishSubtitle: "HOANG LIEN SON & CLOUD PEAKS",
    coordinatesLabel: "22.3364° N · 103.8438° E",
    editorialHeadline: "Biển mây Hoàng Liên Sơn & Ruộng bậc thang Tây Bắc",
    shortHook:
      "Chạm mây trên đỉnh Fansipan 3.143 m, ghé thăm bản làng thổ cẩm H'Mông – Dao Đỏ và sưởi ấm bên ống cơm lam nướng thơm dẻo giữa sương núi.",
    story:
      "Nằm ở độ cao hơn 1.500 m trên sườn dãy Hoàng Liên Sơn, Sa Pa nổi tiếng với thung lũng Mường Hoa, những triền ruộng bậc thang uốn lượn theo mùa nước đổ – mùa lúa chín và nền văn hóa đa sắc màu của đồng bào H'Mông, Dao Đỏ, Tày, Giáy, Xa Phó.",
    accentColor: "#0369a1",
    heroDesktopUrl: "/images/immersive/destinations/sa-pa-hero-desktop.webp",
    heroMobileUrl: "/images/immersive/destinations/sa-pa-hero-mobile.webp",
    midgroundUrl: "/images/immersive/destinations/sa-pa-midground.webp",
    depthMapUrl: "/images/immersive/destinations/sa-pa-depth.webp",
    heroAttribution: "Vivu Vietnam · Wikimedia Commons",
    heroLicense: "CC BY-SA 4.0",
    heroSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Fansipan_summit_spiritual_complex_bare_tree_sea_of_clouds_Sa_Pa_Vietnam.jpg",
    mapsDestination: "Sa Pa, Lào Cai, Việt Nam",
    placeKeywords: ["sa pa", "sapa", "fansipan", "cát cát", "cat cat", "mường hoa", "lào cai", "hoàng liên sơn"],
    aiItineraryPrompt:
      "Hãy lập lịch trình 2 ngày 1 đêm khám phá Sa Pa (Lào Cai) gồm đỉnh Fansipan, thung lũng Mường Hoa, bản Cát Cát, chợ phiên Bắc Hà / Cốc Ly và thưởng thức Cơm lam, đồ nướng Sa Pa.",
    dishes: [
      {
        id: "com-lam-sa-pa",
        name: "Cơm lam ống nứa Sa Pa",
        tagline: "Nếp nương ngâm suối nướng than hồng trong ống tre non",
        locationLabel: "Khu Nhà thờ đá Sa Pa & Bản Cát Cát, Lào Cai",
        description:
          "Gạo nếp nương thu hoạch trên ruộng bậc thang được vo sạch, ngâm nước suối rồi nén vào ống tre hoặc ống nứa tươi bịt lá chuối, xoay đều trên bếp than củi cho đến khi dậy mùi thơm.",
        ingredients: [
          "Gạo nếp nương hạt tròn vùng cao Tây Bắc",
          "Ống tre, ống nứa non giữ lớp màng lụa bên trong",
          "Nước suối đầu nguồn & chút muối hạt",
          "Muối vừng đen hoặc thịt lợn bản nướng xiên",
        ],
        flavorCharacteristics:
          "Hạt cơm dẻo rền, bọc lớp lụa tre mỏng thơm thanh mát hương rừng, bùi béo hơn khi chấm cùng muối vừng rang.",
        localStory:
          "Xưa kia, cơm lam là lương thực tiện lợi mang theo trong những chuyến đi nương dài ngày của đồng bào miền núi; nay trở thành món quà ấm áp đặc trưng mỗi tối sương xuống ở Sa Pa.",
        culturalSignificance:
          "Phản ánh trí tuệ bản địa tận dụng vật liệu tự nhiên từ tre nứa rừng núi để nấu chín gạo nếp mà không cần nồi niêu.",
        mapsQuery: "Ẩm thực Cơm lam Sa Pa, Lào Cai",
        imageUrl: "/images/immersive/cuisine/com-lam-sa-pa.webp",
        attribution: "Alohaohana1994 · Wikimedia Commons",
        license: "CC BY-SA 3.0",
      },
    ],
    cultureItems: [
      {
        id: "sa-pa-clothing",
        category: "Trang phục truyền thống",
        title: "Thổ cẩm H'Mông Đen & Dao Đỏ vùng cao Sa Pa",
        associatedDestination: "Thị xã Sa Pa & Chợ Cốc Ly, Lào Cai",
        description:
          "Trang phục truyền thống nổi bật với chiếc khăn vấn đầu đỏ thẫm đính tua len của phụ nữ Dao Đỏ và bộ váy áo chàm đen thêu hoa văn tinh xảo của người H'Mông Đen.",
        culturalSignificance:
          "Nghề nhuộm chàm và thêu tay thổ cẩm là biểu tượng tự hào văn hóa của phụ nữ Tây Bắc, gắn với những tri thức sử dụng cây chàm, lá rừng bản địa.",
        mapsQuery: "Bản Cát Cát, Sa Pa, Lào Cai",
        imageUrl: "/images/immersive/culture/sa-pa-clothing.webp",
        attribution: "Brian Snelson · Wikimedia Commons",
        license: "CC BY 2.0",
      },
      {
        id: "fansipan-spiritual",
        category: "Kiến trúc cổ",
        title: "Quần thể tâm linh đỉnh Fansipan & Bản Cát Cát",
        associatedDestination: "Đỉnh Fansipan, Hoàng Liên Sơn, Lào Cai",
        description:
          "Hệ thống công trình chùa chiền bằng gỗ lim, đá xanh dựng theo lối kiến trúc chùa cổ Bắc Bộ thế kỷ XV–XVI hòa quyện giữa biển mây ở độ cao 3.143 m.",
        culturalSignificance:
          "Kết nối hành trình chinh phục 'Nóc nhà Đông Dương' với đời sống tâm linh và truyền thống kiến trúc gỗ cổ truyền của người Việt.",
        mapsQuery: "Đỉnh Fansipan, Sa Pa, Lào Cai",
        imageUrl: "/images/immersive/destinations/sa-pa-midground.webp",
        attribution: "Vivu Vietnam · Wikimedia Commons",
        license: "CC BY-SA 4.0",
      },
    ],
  },
  {
    id: "phu-quoc",
    name: "Phú Quốc",
    province: "Kiên Giang",
    regionLabel: "Miền Nam",
    englishSubtitle: "THE PEARL ISLAND & GULF OF THAILAND",
    coordinatesLabel: "10.2899° N · 103.9840° E",
    editorialHeadline: "Đảo ngọc phương Nam với biển xanh Bãi Sao & làng chài cổ",
    shortHook:
      "Thả bước trên bờ cát trắng mịn Bãi Sao, ghé thăm làng chài Hàm Ninh đón bình minh, tìm hiểu nhà thùng nước mắm trăm năm và nếm gỏi cá trích tươi.",
    story:
      "Là hòn đảo lớn nhất Việt Nam nằm trong vịnh Thái Lan, Phú Quốc không chỉ sở hữu rừng nguyên sinh, rạn san hô Nam đảo mà còn lưu giữ nghề làm nước mắm truyền thống ủ chượp trong thùng gỗ bời lời hơn hai thế kỷ cùng vườn tiêu xanh mướt.",
    accentColor: "#0e7490",
    heroDesktopUrl: "/images/immersive/destinations/phu-quoc-hero-desktop.webp",
    heroMobileUrl: "/images/immersive/destinations/phu-quoc-hero-mobile.webp",
    midgroundUrl: "/images/immersive/destinations/phu-quoc-midground.webp",
    depthMapUrl: "/images/immersive/destinations/phu-quoc-depth.webp",
    heroAttribution: "Trantuonglam · Wikimedia Commons",
    heroLicense: "CC BY-SA 4.0",
    heroSourceUrl: "https://commons.wikimedia.org/wiki/File:Bai-sao-phu-quoc-tuonglamphotos.jpg",
    mapsDestination: "Bãi Sao, Phú Quốc, Kiên Giang, Việt Nam",
    placeKeywords: ["phú quốc", "phu quoc", "bãi sao", "bai sao", "hàm ninh", "dương đông", "kiên giang", "an thới"],
    aiItineraryPrompt:
      "Hãy lập lịch trình 3 ngày 2 đêm tại Phú Quốc (Kiên Giang) kết hợp Bãi Sao, làng chài Hàm Ninh, nhà thùng nước mắm truyền thống, vườn tiêu và thưởng thức Gỏi cá trích Phú Quốc.",
    dishes: [
      {
        id: "goi-ca-trich-phu-quoc",
        name: "Gỏi cá trích Phú Quốc",
        tagline: "Phi lê cá trích tươi cuốn dừa nạo, rau rừng & nước mắm nhĩ",
        locationLabel: "Làng chài Hàm Ninh & Chợ đêm Dương Đông, Phú Quốc",
        description:
          "Cá trích vừa cập bến được làm sạch, thái phi lê mỏng trộn giấm nuôi và hành tây cho tái dịu, ăn cuốn bánh tráng cùng rau rừng đảo ngọc, dừa nạo và đậu phộng.",
        ingredients: [
          "Cá trích tươi phi lê trong ngày",
          "Dừa nạo sợi, hành tây tím, ớt thái chỉ",
          "Rau rừng Phú Quốc (đọt bằng lăng, trâm ổi, lá xoài non)",
          "Bánh tráng dẻo & đậu phộng rang giã nhỏ",
          "Nước chấm pha từ nước mắm nhĩ Phú Quốc, chanh, tỏi ớt",
        ],
        flavorCharacteristics:
          "Thịt cá ngọt thanh không hề tanh, hòa quyện vị béo của dừa nạo, vị chát nhẹ của rau rừng và hậu vị mặn ngọt đậm đà của nước mắm cốt.",
        localStory:
          "Ngư dân Phú Quốc thường chế biến gỏi cá trích ngay sau những chuyến biển rạng sáng để giữ trọn độ tươi giòn của cá và tận dụng các loại lá rừng hái quanh sườn đồi đảo.",
        culturalSignificance:
          "Đại diện tiêu biểu cho văn hóa ẩm thực biển đảo Tây Nam Bộ, nơi sản vật đại dương gặp gỡ hương vị vườn rừng và tinh hoa nước mắm trăm năm.",
        mapsQuery: "Gỏi cá trích Làng chài Hàm Ninh, Phú Quốc",
        imageUrl: "/images/immersive/cuisine/goi-ca-trich-phu-quoc.webp",
        attribution: "OlBoes · Wikimedia Commons",
        license: "CC BY-SA 4.0",
      },
    ],
    cultureItems: [
      {
        id: "phu-quoc-fishing-village",
        category: "Nghề thủ công & Lễ hội",
        title: "Làng chài Hàm Ninh & Nghề nước mắm truyền thống",
        associatedDestination: "Hàm Ninh & Dương Đông, Phú Quốc",
        description:
          "Những dãy nhà sàn ven biển gắn liền với nhịp thuyền thúng, lưới cá cơm than và các nhà thùng gỗ ủ nước mắm nhĩ độ đạm cao theo phương pháp cổ truyền.",
        culturalSignificance:
          "Nghề làm nước mắm Phú Quốc được công nhận là Di sản văn hóa phi vật thể quốc gia và đạt chỉ dẫn địa lý bảo hộ tại châu Âu, là niềm tự hào của cư dân đảo ngọc.",
        mapsQuery: "Làng chài Hàm Ninh, Phú Quốc, Kiên Giang",
        imageUrl: "/images/immersive/culture/phu-quoc-fishing-village.webp",
        attribution: "Elmschrat · Wikimedia Commons",
        license: "CC0",
      },
      {
        id: "phu-quoc-coastal-heritage",
        category: "Di tích lịch sử",
        title: "Bãi Sao & Văn hóa biển đảo Kiên Giang",
        associatedDestination: "An Thới, Phú Quốc, Kiên Giang",
        description:
          "Vịnh biển kín gió hình vòng cung phía đông nam đảo với hàng dừa nghiêng bóng và cộng đồng cư dân biển giữ truyền thống thờ Cá Ông (Lễ hội Nghinh Ông) cầu bình an.",
        culturalSignificance:
          "Thể hiện tín ngưỡng dân gian vùng biển Nam Bộ, gắn kết tình đoàn kết ngư dân trong những chuyến vươn khơi.",
        mapsQuery: "Bãi Sao, Phú Quốc, Kiên Giang",
        imageUrl: "/images/immersive/destinations/phu-quoc-midground.webp",
        attribution: "Trantuonglam · Wikimedia Commons",
        license: "CC BY-SA 4.0",
      },
    ],
  },
  {
    id: "ha-noi",
    name: "Hà Nội",
    province: "Hà Nội",
    regionLabel: "Miền Bắc",
    englishSubtitle: "THANG LONG · THOUSAND YEARS OF HERITAGE",
    coordinatesLabel: "21.0285° N · 105.8542° E",
    editorialHeadline: "Thăng Long nghìn năm văn hiến bên mặt hồ Hoàn Kiếm",
    shortHook:
      "Cảm nhận nhịp sống thanh lịch của 36 phố phường, ngắm Tháp Rùa – Chùa Một Cột – Cầu Long Biên và thưởng thức Phở, Bún chả, Cà phê trứng cổ truyền.",
    story:
      "Từ dấu mốc định đô Thăng Long năm 1010 của vua Lý Thái Tổ, Hà Nội lưu giữ bề dày lịch sử qua Hoàng thành, Văn Miếu – Quốc Tử Giám, khu Phố cổ 36 phố phường nghề và nét giao thoa kiến trúc Á – Âu trầm mặc bên sông Hồng.",
    accentColor: "#991b1b",
    heroDesktopUrl: "/images/immersive/destinations/ha-noi-hero-desktop.webp",
    heroMobileUrl: "/images/immersive/destinations/ha-noi-hero-mobile.webp",
    midgroundUrl: "/images/immersive/destinations/ha-noi-midground.webp",
    depthMapUrl: "/images/immersive/destinations/ha-noi-depth.webp",
    heroAttribution: "Chuhai07 · Wikimedia Commons",
    heroLicense: "CC0",
    heroSourceUrl: "https://commons.wikimedia.org/wiki/File:Hoan_Kiem_10082026.jpg",
    mapsDestination: "Hồ Hoàn Kiếm, Hoàn Kiếm, Hà Nội, Việt Nam",
    placeKeywords: ["hà nội", "ha noi", "hoàn kiếm", "hoan kiem", "một cột", "long biên", "trấn quốc", "phố cổ", "văn miếu"],
    aiItineraryPrompt:
      "Hãy lập lịch trình 2 ngày tại Hà Nội tham quan Hồ Hoàn Kiếm, Phố cổ 36 phố phường, Chùa Một Cột, Cầu Long Biên, xem Múa rối nước Thăng Long và thưởng thức Phở Hà Nội, Bún chả, Cà phê trứng.",
    dishes: [
      {
        id: "pho-ha-noi",
        name: "Phở Hà Nội",
        tagline: "Nước dùng trong veo ngọt thanh hương quế hồi thảo quả",
        locationLabel: "Khu Phố cổ & quanh Hồ Hoàn Kiếm, Hà Nội",
        description:
          "Món ăn biểu tượng của buổi sáng Hà Nội gồm bánh phở tráng mỏng mềm mượt, thịt bò tái chín hoặc nạm gầu thái mỏng chan nước dùng ninh xương bò trong vắt.",
        ingredients: [
          "Xương ống bò ninh lửa nhỏ suốt 10–12 giờ",
          "Gừng nướng, hành khô nướng, thảo quả, hoa hồi, quế chi",
          "Bánh phở gạo tẻ tráng tay",
          "Thịt bò thăn, nạm, gầu hoa",
          "Hành hoa chẻ, rau mùi, quẩy giòn và dấm tỏi ớt",
        ],
        flavorCharacteristics:
          "Trong trẻo, thanh tao nhưng sâu vị ngọt xương, thoảng hương thảo mộc nướng ấm áp mà không lấn át vị thơm thịt bò.",
        localStory:
          "Hình thành đầu thế kỷ XX tại đồng bằng Bắc Bộ và thăng hoa trên những gánh phở phố cổ Hà Nội, phở gắn liền với nếp sống tinh tế của người Tràng An.",
        culturalSignificance:
          "Tri thức dân gian Phở Hà Nội đã được ghi danh là Di sản văn hóa phi vật thể quốc gia, trở thành đại sứ ẩm thực Việt Nam trên toàn thế giới.",
        mapsQuery: "Phở Hà Nội, Hoàn Kiếm, Hà Nội",
        imageUrl: "/images/immersive/cuisine/pho-ha-noi.webp",
        attribution: "Vyacheslav Argenberg · Wikimedia Commons",
        license: "CC BY 4.0",
      },
      {
        id: "bun-cha-ha-noi",
        name: "Bún chả Hà Nội",
        tagline: "Chả nướng than hoa thơm lừng & nước chấm chua ngọt hài hòa",
        locationLabel: "Phố Hàng Mành, Hàng Quạt & Phố cổ Hà Nội",
        description:
          "Thịt ba chỉ thái lát và chả băm ướp nước hàng, hành tỏi nướng xém cạnh trên bếp than hoa, thả vào bát nước chấm ấm có su hào – cà rốt ngâm giòn, ăn cùng bún rối và rau sống.",
        ingredients: [
          "Thịt ba chỉ & thịt nạc vai băm ướp nước mắm, tiêu, hành khô",
          "Bún lá / bún rối sợi nhỏ trắng mịn",
          "Su hào hoặc đu đủ xanh tỉa mỏng ngâm giấm đường",
          "Nước chấm pha thanh nhẹ có tỏi ớt",
          "Xà lách, kinh giới, tía tô, rau mùi",
        ],
        flavorCharacteristics:
          "Hòa quyện mùi khói than hoa quyến rũ, độ mềm mọng của thịt nướng và vị chua ngọt thanh thoát của bát nước chấm ấm.",
        localStory:
          "Cứ mỗi trưa nắng nhẹ qua những con phố cổ Hà Nội, làn khói thơm từ hàng quạt chả than hoa lại níu chân thực khách ghé vào bữa trưa giản dị mà tròn vị.",
        culturalSignificance:
          "Một trong những biểu tượng ẩm thực đường phố kinh điển của thủ đô, thể hiện sự cân bằng âm dương trong bữa ăn truyền thống miền Bắc.",
        mapsQuery: "Bún chả Phố cổ Hà Nội",
        imageUrl: "/images/immersive/cuisine/bun-cha-ha-noi.webp",
        attribution: "stu_spivack · Wikimedia Commons",
        license: "CC BY-SA 2.0",
      },
      {
        id: "ca-phe-trung-ha-noi",
        name: "Cà phê trứng phố cổ",
        tagline: "Lớp kem trứng đánh bông mịn màng trên nền cà phê phin đậm",
        locationLabel: "Phố Nguyễn Hữu Huân & Hàng Gai, Hoàn Kiếm, Hà Nội",
        description:
          "Thức uống sáng tạo tại Hà Nội từ năm 1946 với lớp kem lòng đỏ trứng gà đánh bông mịn như nhung phủ trên cà phê phin đen nóng giữ ấm trong bát nước.",
        ingredients: [
          "Cà phê rang mộc pha phin đậm đặc",
          "Lòng đỏ trứng gà tươi đánh bông",
          "Sữa đặc có đường & chút mật ong hoặc vani",
          "Bát nước ấm giữ nhiệt tách cà phê",
        ],
        flavorCharacteristics:
          "Béo ngậy, thơm ngọt tựa bánh custard nhưng vẫn giữ trọn vị đắng thanh và hậu vị tỉnh táo của cà phê Việt.",
        localStory:
          "Ra đời trong thời kỳ sữa tươi khan hiếm tại Hà Nội thập niên 1940, sáng kiến thay sữa bằng lòng đỏ trứng đánh bông đã tạo nên một biểu tượng cà phê độc đáo không nơi nào có được.",
        culturalSignificance:
          "Minh chứng cho sự khéo léo, sáng tạo và tinh thần thưởng thức cà phê đầy thi vị của người Hà Nội qua nhiều thế hệ.",
        mapsQuery: "Cà phê trứng Phố cổ Hà Nội",
        imageUrl: "/images/immersive/cuisine/ca-phe-trung-ha-noi.webp",
        attribution: "David McKelvey · Wikimedia Commons",
        license: "CC BY 2.0",
      },
    ],
    cultureItems: [
      {
        id: "ha-noi-water-puppet",
        category: "Nghề thủ công & Lễ hội",
        title: "Nghệ thuật Múa rối nước Thăng Long",
        associatedDestination: "Nhà hát Múa rối Thăng Long, Hoàn Kiếm, Hà Nội",
        description:
          "Loại hình sân khấu dân gian hơn một nghìn năm tuổi bắt nguồn từ vùng đồng bằng sông Hồng, nơi nghệ nhân đứng sau mành tre điều khiển những con rối gỗ sơn son trên mặt thủy đình.",
        culturalSignificance:
          "Tái hiện sinh động đời sống cày cấy, lễ hội làng quê và truyền thuyết lịch sử Việt Nam qua âm nhạc chèo truyền thống.",
        mapsQuery: "Nhà hát Múa rối Thăng Long, Hà Nội",
        imageUrl: "/images/immersive/culture/ha-noi-water-puppet.webp",
        attribution: "McKay Savage · Wikimedia Commons",
        license: "CC BY 2.0",
      },
      {
        id: "chua-mot-cot-ha-noi",
        category: "Kiến trúc cổ",
        title: "Chùa Một Cột (Diên Hựu Tự) & Di sản Lý – Trần",
        associatedDestination: "Quận Ba Đình, Hà Nội",
        description:
          "Ngôi chùa gỗ nhỏ nhắn xây dựng năm 1049 dưới thời vua Lý Thái Tông với kết cấu hệ thống kèo gỗ vươn trên một cột đá giữa hồ Linh Chiểu, tạo dáng như đóa sen nở trên mặt nước.",
        culturalSignificance:
          "Kiệt tác kiến trúc Phật giáo độc đáo bậc nhất Việt Nam, biểu trưng cho khát vọng hòa bình, trí tuệ và văn hiến Thăng Long.",
        mapsQuery: "Chùa Một Cột, Ba Đình, Hà Nội",
        imageUrl: "/images/immersive/monuments/chua-mot-cot-ha-noi.webp",
        attribution: "Staffan Scherz · Wikimedia Commons",
        license: "CC BY 2.0",
      },
      {
        id: "cau-long-bien-ha-noi",
        category: "Di tích lịch sử",
        title: "Cầu Long Biên & Hồ Hoàn Kiếm nghìn năm văn hiến",
        associatedDestination: "Long Biên & Hoàn Kiếm, Hà Nội",
        description:
          "Cây cầu thép bắc qua sông Hồng khánh thành năm 1902 kết nối đôi bờ bãi giữa xanh mướt cùng không gian văn hóa Hồ Gươm, cầu Thê Húc và đền Ngọc Sơn.",
        culturalSignificance:
          "Chứng nhân lịch sử xuyên qua hai thế kỷ của Thủ đô Hà Nội, lưu giữ ký ức đô thị và nhịp sống sớm mai bên sông Hồng.",
        mapsQuery: "Cầu Long Biên, Hà Nội",
        imageUrl: "/images/immersive/monuments/cau-long-bien-ha-noi.webp",
        attribution: "Pierre De Hanscutter · Wikimedia Commons",
        license: "CC BY-SA 3.0",
      },
    ],
  },
  {
    id: "tp-hcm",
    name: "TP. Hồ Chí Minh",
    province: "TP. Hồ Chí Minh",
    regionLabel: "Miền Nam",
    englishSubtitle: "SAIGON · DYNAMIC SOUTHERN METROPOLIS",
    coordinatesLabel: "10.7769° N · 106.7009° E",
    editorialHeadline: "Đô thị phương Nam sôi động & Di sản kiến trúc Sài Gòn",
    shortHook:
      "Khám phá Nhà thờ Đức Bà, Dinh Độc Lập, Chợ Bến Thành trăm năm tuổi, thưởng thức đĩa cơm tấm sườn bì chả nóng hổi và giao lưu văn hóa phương Nam.",
    story:
      "Nằm bên dòng sông Sài Gòn uốn lượn, Thành phố Hồ Chí Minh là trung tâm kinh tế, văn hóa cởi mở bậc nhất cả nước. Nơi đây lưu giữ hài hòa những công trình di sản kiến trúc cuối thế kỷ XIX – giữa thế kỷ XX bên cạnh nhịp sống phố thị trẻ trung và kho tàng ẩm thực từ khắp mọi miền hội tụ.",
    accentColor: "#b91c1c",
    heroDesktopUrl: "/images/immersive/destinations/tp-hcm-hero-desktop.webp",
    heroMobileUrl: "/images/immersive/destinations/tp-hcm-hero-mobile.webp",
    midgroundUrl: "/images/immersive/destinations/tp-hcm-midground.webp",
    depthMapUrl: "/images/immersive/destinations/tp-hcm-depth.webp",
    heroAttribution: "Diego Delso · Wikimedia Commons",
    heroLicense: "CC BY-SA 3.0",
    heroSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Bas%C3%ADlica_de_Nuestra_Se%C3%B1ora,_Ciudad_Ho_Chi_Minh,_Vietnam,_2013-08-14,_DD_05.JPG",
    mapsDestination: "Nhà thờ Đức Bà Sài Gòn, Quận 1, TP. Hồ Chí Minh",
    placeKeywords: ["tp. hcm", "tp hcm", "hồ chí minh", "ho chi minh", "sài gòn", "sai gon", "đức bà", "độc lập", "bến thành", "quận 1"],
    aiItineraryPrompt:
      "Hãy lập lịch trình 2 ngày khám phá TP. Hồ Chí Minh (Sài Gòn) gồm Nhà thờ Đức Bà, Bưu điện Trung tâm, Dinh Độc Lập, Chợ Bến Thành và thưởng thức Cơm tấm sườn bì chả Sài Gòn.",
    dishes: [
      {
        id: "com-tam-sai-gon",
        name: "Cơm tấm sườn bì chả Sài Gòn",
        tagline: "Hạt cơm tấm tơi thơm ăn cùng sườn nướng mật ong, bì & chả trứng",
        locationLabel: "Quận 1, Quận 3 & Phú Nhuận, TP. Hồ Chí Minh",
        description:
          "Đĩa cơm nấu từ hạt gạo tấm bể nhỏ mềm tơi, ăn kèm sườn cốt lết tẩm ướp nướng than thơm lừng, bì heo trộn thính, chả trứng hấp, mỡ hành và đồ chua.",
        ingredients: [
          "Gạo tấm thơm dẻo nấu tơi hạt",
          "Sườn cốt lết ướp mật ong, sả, tỏi nướng than hồng",
          "Bì heo thái sợi trộn thính gạo rang",
          "Chả trứng hấp mộc nhĩ bún tàu",
          "Mỡ hành phi, đồ chua củ cải cà rốt & nước mắm kẹo chua ngọt",
        ],
        flavorCharacteristics:
          "Hòa quyện vị ngọt mặn đậm đà của sườn nướng cháy cạnh, béo bùi mỡ hành, thơm mùi thính và chén nước mắm kẹo sánh dịu.",
        localStory:
          "Từ món ăn sáng giản dị tận dụng hạt gạo tấm của người lao động miền Nam xưa, cơm tấm Sài Gòn đã trở thành món ăn quốc dân có mặt từ hẻm nhỏ đến nhà hàng hiện đại.",
        culturalSignificance:
          "Phản ánh tinh thần cởi mở, hào phóng và biết trân trọng từng hạt gạo của văn hóa ẩm thực Nam Bộ.",
        mapsQuery: "Cơm tấm Sài Gòn, Quận 1, TP. Hồ Chí Minh",
        imageUrl: "/images/immersive/cuisine/com-tam-sai-gon.webp",
        attribution: "Kham Tran · Wikimedia Commons",
        license: "CC BY-SA 3.0",
      },
    ],
    cultureItems: [
      {
        id: "dinh-doc-lap-tp-hcm",
        category: "Di tích lịch sử",
        title: "Dinh Độc Lập (Hội trường Thống Nhất)",
        associatedDestination: "135 Nam Kỳ Khởi Nghĩa, Quận 1, TP. Hồ Chí Minh",
        description:
          "Công trình kiến trúc hiện đại tiêu biểu của kiến trúc sư Ngô Viết Thụ hoàn thành năm 1966, kết hợp triết lý phong thủy phương Đông với hệ lam chắn nắng hình đốt trúc thanh thoát.",
        culturalSignificance:
          "Di tích quốc gia đặc biệt gắn với dấu mốc lịch sử thống nhất đất nước ngày 30/4/1975 và là kiệt tác kiến trúc nhiệt đới giữa lòng Sài Gòn.",
        mapsQuery: "Dinh Độc Lập, Quận 1, TP. Hồ Chí Minh",
        imageUrl: "/images/immersive/monuments/dinh-doc-lap-tp-hcm.webp",
        attribution: "Yesvn123 · Wikimedia Commons",
        license: "CC BY-SA 4.0",
      },
      {
        id: "cho-ben-thanh-tp-hcm",
        category: "Kiến trúc cổ",
        title: "Chợ Bến Thành & Nhà thờ Đức Bà Sài Gòn",
        associatedDestination: "Quận 1, TP. Hồ Chí Minh",
        description:
          "Cụm kiến trúc biểu tượng của trung tâm Sài Gòn gồm tháp đồng hồ Chợ Bến Thành khánh thành năm 1914 và Nhà thờ Đức Bà xây bằng gạch trần Marseille không tô trát.",
        culturalSignificance:
          "Lưu giữ ký ức giao thương sầm uất hơn một thế kỷ của đô thị Sài Gòn – Gia Định và giao lưu mỹ thuật đô thị đặc sắc.",
        mapsQuery: "Chợ Bến Thành, Quận 1, TP. Hồ Chí Minh",
        imageUrl: "/images/immersive/monuments/cho-ben-thanh-tp-hcm.webp",
        attribution: "Riza · Wikimedia Commons",
        license: "CC BY 2.0",
      },
      {
        id: "tay-nguyen-cong-chieng",
        category: "Nghề thủ công & Lễ hội",
        title: "Không gian giao lưu văn hóa Tây Nguyên – Nam Bộ",
        associatedDestination: "Bảo tàng & Các không gian văn hóa TP. Hồ Chí Minh",
        description:
          "Là nơi hội tụ đa dạng vùng miền, TP. Hồ Chí Minh thường xuyên tổ chức các chương trình giới thiệu nghệ thuật dân gian từ Đờn ca tài tử Nam Bộ đến Không gian văn hóa Cồng chiêng Tây Nguyên.",
        culturalSignificance:
          "Thể hiện vai trò cầu nối văn hóa giữa các cộng đồng dân tộc trên cả nước, tôn vinh những di sản phi vật thể được UNESCO công nhận.",
        mapsQuery: "Bảo tàng Lịch sử TP. Hồ Chí Minh, Quận 1",
        imageUrl: "/images/immersive/culture/tay-nguyen-cong-chieng.webp",
        attribution: "Bùi Thụy Đào Nguyên · Wikimedia Commons",
        license: "CC BY-SA 3.0",
      },
    ],
  },
];

export function getDestinationWorldById(id: string): DestinationWorld {
  const normalized = (id ?? "").trim().toLowerCase();
  return DESTINATION_WORLDS.find((world) => world.id === normalized) ?? DESTINATION_WORLDS[0];
}

function normalizeSearchText(value: string | undefined | null): string {
  return (value ?? "").normalize("NFC").toLowerCase();
}

export function matchPlaceForDestinationWorld<
  T extends { id: number | string; name: string; description?: string },
>(world: DestinationWorld, places: T[] | null | undefined): T | undefined {
  if (!places || places.length === 0) return undefined;
  const keywords = world.placeKeywords.map((kw) => normalizeSearchText(kw)).filter(Boolean);
  if (keywords.length === 0) return undefined;

  // Prefer name match first, then description match
  for (const place of places) {
    const nameText = normalizeSearchText(place.name);
    if (keywords.some((kw) => nameText.includes(kw))) {
      return place;
    }
  }
  for (const place of places) {
    const descText = normalizeSearchText(place.description);
    if (descText && keywords.some((kw) => descText.includes(kw))) {
      return place;
    }
  }
  return undefined;
}
