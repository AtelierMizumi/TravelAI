export interface DishItem {
  id: string;
  name: string;
  tagline: string;
  story: string;
  enjoyArea: string;
  mapsQuery: string;
  imageUrl: string;
  attribution: string;
  license: string;
}

export interface CulinaryRegion {
  id: string;
  name: string;
  englishSubtitle: string;
  intro: string;
  landscapeUrl: string;
  nearbyLandmarks: string[];
  mapsDestination: string;
  dishes: DishItem[];
}

export interface CultureStory {
  id: string;
  region: string;
  category: string;
  title: string;
  summary: string;
  imageUrl: string;
  mapsDestination: string;
  attribution: string;
  license: string;
}

export interface JourneySlot {
  timeOfDay: string;
  title: string;
  activities: string[];
  dishHighlight: string;
}

export interface SampleJourneyPlan {
  id: string;
  title: string;
  region: string;
  duration: string;
  summary: string;
  aiPrompt: string;
  mapsDestination: string;
  slots: JourneySlot[];
}

export const TASTE_OF_VIETNAM_REGIONS: CulinaryRegion[] = [
  {
    id: "hoi-an",
    name: "Hội An",
    englishSubtitle: "THE TASTE OF ANCIENT TOWN",
    intro:
      "Ẩm thực phố cổ Hội An là sự giao hòa tinh tế giữa vị đậm đà miền Trung và dấu ấn thương cảng quốc tế hơn bốn thế kỷ.",
    landscapeUrl: "/images/journey/01-hoi-an.jpg",
    nearbyLandmarks: ["Phố cổ Hội An", "Chùa Cầu", "Chợ Hội An"],
    mapsDestination: "Phố cổ Hội An, Quảng Nam, Việt Nam",
    dishes: [
      {
        id: "cao-lau",
        name: "Cao lầu",
        tagline: "Sợi mì vàng dai đặc trưng của phố cổ",
        story:
          "Cao lầu gắn liền với nguồn nước giếng Bá Lễ và tro củi tràm Cù Lao Chàm, ăn cùng thịt xá xíu, tóp mỡ giòn và rau sống Trà Quế.",
        enjoyArea: "Khu phố cổ & Chợ Hội An",
        mapsQuery: "Cao lầu Chợ Hội An, Quảng Nam",
        imageUrl: "/images/culture/cao-lau.jpg",
        attribution: "Alpha · Wikimedia Commons",
        license: "CC BY-SA 2.0",
      },
      {
        id: "banh-mi-hoi-an",
        name: "Bánh mì Hội An",
        tagline: "Vỏ giòn rụm, nhân thịt nướng & nước sốt thảo mộc",
        story:
          "Ổ bánh mì nướng nóng giòn kết hợp pate, thịt xíu, đồ chua và nước sốt gia truyền tạo nên hương vị đường phố trứ danh.",
        enjoyArea: "Các tuyến phố Phan Chu Trinh & Trần Phú, Hội An",
        mapsQuery: "Bánh mì Hội An, Quảng Nam",
        imageUrl: "/images/culture/banh-mi.jpg",
        attribution: "Hồ Trọng Ba · Wikimedia Commons",
        license: "CC BY-SA 4.0",
      },
      {
        id: "mi-quang-hoi-an",
        name: "Mì Quảng",
        tagline: "Hương vị đậm đà đất Quảng Nam",
        story:
          "Sợi mì gạo dày mềm chan ít nước dùng đậm vị nghệ, tôm thịt, đậu phộng rang và bánh tráng nướng giòn.",
        enjoyArea: "Chợ Hội An & khu ẩm thực phố cổ",
        mapsQuery: "Mì Quảng Hội An, Quảng Nam",
        imageUrl: "/images/culture/mi-quang.jpg",
        attribution: "Jpatokal · Wikimedia Commons",
        license: "CC BY-SA 4.0",
      },
    ],
  },
  {
    id: "hue",
    name: "Huế",
    englishSubtitle: "THE ROYAL CUISINE",
    intro:
      "Từ những món ăn cung đình cầu kỳ đến gánh hàng rong ven sông Hương, ẩm thực Huế tinh tế trong từng gia vị cay nồng.",
    landscapeUrl: "/images/culture/hue-imperial.jpg",
    nearbyLandmarks: ["Đại Nội Huế", "Chợ Đông Ba", "Sông Hương"],
    mapsDestination: "Đại Nội Huế, Thừa Thiên Huế, Việt Nam",
    dishes: [
      {
        id: "bun-bo-hue",
        name: "Bún bò Huế",
        tagline: "Nước dùng sả ruốc đậm vị cố đô",
        story:
          "Nồi nước dùng ninh xương hòa quyện hương sả và mắm ruốc Huế, ăn kèm bắp bò, chả cua và rau sống thái nhỏ.",
        enjoyArea: "Khu vực Chợ Đông Ba & trung tâm TP. Huế",
        mapsQuery: "Bún bò Huế, TP Huế",
        imageUrl: "/images/culture/bun-bo-hue.jpg",
        attribution: "Kham Tran · Wikimedia Commons",
        license: "CC BY 3.0",
      },
      {
        id: "banh-beo-hue",
        name: "Bánh bèo Huế",
        tagline: "Chén bánh gạo mềm mịn với tôm chấy & tóp mỡ",
        story:
          "Từng chén bánh bèo trắng mịn rắc tôm chấy vàng ươm, mỡ hành và da heo giòn, chan nước mắm ngọt pha ớt xanh.",
        enjoyArea: "Khu ẩm thực Chợ Đông Ba & đường Nguyễn Bỉnh Khiêm, Huế",
        mapsQuery: "Bánh bèo Huế, TP Huế",
        imageUrl: "/images/culture/banh-beo.jpg",
        attribution: "Ron Diggity · Wikimedia Commons",
        license: "CC BY-SA 2.0",
      },
    ],
  },
  {
    id: "ha-noi",
    name: "Hà Nội",
    englishSubtitle: "THE TASTE OF HANOI",
    intro:
      "Ẩm thực Hà Nội thanh tao, coi trọng sự cân bằng tinh tế của nước dùng trong veo, rau thơm theo mùa và nhịp sống phố cổ.",
    landscapeUrl: "/images/landmarks/ho_hoan_kiem.jpg",
    nearbyLandmarks: ["Hồ Hoàn Kiếm", "Phố cổ Hà Nội", "Văn Miếu – Quốc Tử Giám"],
    mapsDestination: "Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội",
    dishes: [
      {
        id: "pho-ha-noi",
        name: "Phở Hà Nội",
        tagline: "Nước dùng trong ngọt thanh hương quế hồi",
        story:
          "Món ăn biểu tượng của buổi sáng Hà Nội với bánh phở mềm, thịt bò tái chín và nước xương hầm trong vắt.",
        enjoyArea: "Khu Phố cổ & quanh Hồ Hoàn Kiếm",
        mapsQuery: "Phở Hà Nội, Hoàn Kiếm, Hà Nội",
        imageUrl: "/images/culture/pho-ha-noi.jpg",
        attribution: "Vyacheslav Argenberg · Wikimedia Commons",
        license: "CC BY 4.0",
      },
      {
        id: "bun-cha",
        name: "Bún chả",
        tagline: "Chả nướng than hoa thơm lừng & nước chấm chua ngọt",
        story:
          "Thịt ba chỉ và chả băm nướng trên than hồng, dùng cùng bún rối, dưa góp đu đủ cà rốt và rau sống tươi.",
        enjoyArea: "Khu Phố cổ Hà Nội",
        mapsQuery: "Bún chả Phố cổ Hà Nội",
        imageUrl: "/images/culture/bun-cha.jpg",
        attribution: "stu_spivack · Wikimedia Commons",
        license: "CC BY-SA 2.0",
      },
      {
        id: "ca-phe-trung",
        name: "Cà phê trứng",
        tagline: "Lớp kem trứng béo mịn trên nền cà phê phin đậm",
        story:
          "Thức uống sáng tạo tại Hà Nội từ thập niên 1940, kết hợp lòng đỏ trứng đánh bông mịn cùng cà phê đen nóng.",
        enjoyArea: "Quanh Hồ Hoàn Kiếm & Phố cổ Hà Nội",
        mapsQuery: "Cà phê trứng Phố cổ Hà Nội",
        imageUrl: "/images/culture/ca-phe-trung.jpg",
        attribution: "David McKelvey · Wikimedia Commons",
        license: "CC BY 2.0",
      },
    ],
  },
  {
    id: "da-nang",
    name: "Đà Nẵng",
    englishSubtitle: "TASTE OF THE COAST",
    intro:
      "Thành phố biển năng động với hương vị miền Trung phóng khoáng, kết hợp hải sản tươi sống và các món bánh dân dã.",
    landscapeUrl: "/images/journey/02-ba-na-clouds.jpg",
    nearbyLandmarks: ["Bán đảo Sơn Trà", "Ngũ Hành Sơn", "Cầu Rồng", "Chợ Cồn"],
    mapsDestination: "Chợ Cồn, Đà Nẵng, Việt Nam",
    dishes: [
      {
        id: "mi-quang-da-nang",
        name: "Mì Quảng Đà Nẵng",
        tagline: "Đậm vị tôm thịt, gà ta hoặc cá lóc",
        story:
          "Món ăn quen thuộc từ sáng đến tối của người Đà Nẵng, ăn kèm rau cải non, hoa chuối bào và ớt xanh.",
        enjoyArea: "Chợ Cồn & trung tâm Hải Châu, Đà Nẵng",
        mapsQuery: "Mì Quảng Đà Nẵng",
        imageUrl: "/images/culture/mi-quang.jpg",
        attribution: "Jpatokal · Wikimedia Commons",
        license: "CC BY-SA 4.0",
      },
      {
        id: "banh-xeo-da-nang",
        name: "Bánh xèo miền Trung",
        tagline: "Vỏ vàng giòn cuốn bánh tráng & nước lèo đậu phộng",
        story:
          "Bánh xèo đổ chảo nhỏ giòn rụm nhân tôm thịt giá đỗ, cuốn cùng rau sống và chấm tương đậu phộng béo bùi.",
        enjoyArea: "Khu ẩm thực Chợ Cồn & đường Hoàng Diệu, Đà Nẵng",
        mapsQuery: "Bánh xèo Đà Nẵng",
        imageUrl: "/images/culture/banh-xeo.jpg",
        attribution: "Wikimedia Commons",
        license: "Public domain",
      },
    ],
  },
  {
    id: "ninh-binh",
    name: "Ninh Bình",
    englishSubtitle: "TASTE OF THE COUNTRYSIDE",
    intro:
      "Vùng đất cố đô Hoa Lư lưu giữ hương vị đồng quê mộc mạc giữa những dãy núi đá vôi và cánh đồng lúa chín.",
    landscapeUrl: "/images/journey/05-trang-an.jpg",
    nearbyLandmarks: ["Tràng An", "Tam Cốc", "Hang Múa", "Cố đô Hoa Lư"],
    mapsDestination: "Tràng An, Ninh Bình, Việt Nam",
    dishes: [
      {
        id: "com-chay-ninh-binh",
        name: "Cơm cháy Ninh Bình",
        tagline: "Giòn tan ăn kèm ruốc hoặc sốt dê núi",
        story:
          "Gạo nếp tuyển chọn ép khuôn phơi nắng và chiên phồng vàng rụm, thường thưởng thức cùng thịt dê núi xào lăn.",
        enjoyArea: "Khu du lịch Tràng An & trung tâm Ninh Bình",
        mapsQuery: "Đặc sản cơm cháy dê núi Ninh Bình",
        imageUrl: "/images/culture/com-chay.jpg",
        attribution: "nguoicodo · Wikimedia Commons",
        license: "Public domain",
      },
    ],
  },
  {
    id: "sa-pa",
    name: "Sa Pa",
    englishSubtitle: "TASTE OF THE MOUNTAINS",
    intro:
      "Trong làn sương lạnh vùng cao Tây Bắc, ẩm thực Sa Pa ấm áp với hương thơm ống nứa, đồ nướng than hồng và cá suối.",
    landscapeUrl: "/images/journey/04-fansipan-clouds.jpg",
    nearbyLandmarks: ["Bản Cát Cát", "Đỉnh Fansipan", "Nhà thờ đá Sa Pa"],
    mapsDestination: "Thị xã Sa Pa, Lào Cai, Việt Nam",
    dishes: [
      {
        id: "com-lam-sapa",
        name: "Cơm lam & Đồ nướng Sa Pa",
        tagline: "Gạo nếp nương nướng trong ống tre thơm dẻo",
        story:
          "Gạo nếp nương ngâm suối nướng chín trên than củi trong ống tre non, ăn cùng muối vừng và thịt lợn bản nướng.",
        enjoyArea: "Khu phố ẩm thực gần Nhà thờ đá Sa Pa & Bản Cát Cát",
        mapsQuery: "Ẩm thực Sa Pa, Lào Cai",
        imageUrl: "/images/culture/com-lam.jpg",
        attribution: "Alohaohana1994 · Wikimedia Commons",
        license: "CC BY-SA 3.0",
      },
    ],
  },
];

export const LOCAL_CULTURE_STORIES: CultureStory[] = [
  {
    id: "culture-hoi-an",
    region: "Hội An · Quảng Nam",
    category: "Làng nghề & Đêm rằm Phố cổ",
    title: "Đèn lồng lụa & Kiến trúc thương cảng cổ",
    summary:
      "Ánh sáng đèn lồng thủ công hòa cùng nhà gỗ mái ngói âm dương tạo nên nhịp sống chậm rãi và bản sắc di sản riêng biệt của Hội An.",
    imageUrl: "/images/culture/hoi-an-lanterns.jpg",
    mapsDestination: "Phố cổ Hội An, Quảng Nam",
    attribution: "viajar24h.com · Wikimedia Commons",
    license: "CC BY 2.0",
  },
  {
    id: "culture-hue",
    region: "Huế · Thừa Thiên Huế",
    category: "Di sản Cung đình",
    title: "Kiến trúc Hoàng thành, Áo dài & Nhã nhạc cung đình",
    summary:
      "Kinh đô triều Nguyễn lưu giữ nghệ thuật Nhã nhạc cung đình Huế (Di sản UNESCO), tà áo dài tím và lễ nghi truyền thống sâu lắng.",
    imageUrl: "/images/culture/hue-imperial.jpg",
    mapsDestination: "Đại Nội Huế, Thừa Thiên Huế",
    attribution: "CEphoto, Uwe Aranas · Wikimedia Commons",
    license: "CC BY-SA 3.0",
  },
  {
    id: "culture-north",
    region: "Bắc Bộ · Hà Nội",
    category: "Nghệ thuật Dân gian",
    title: "Múa rối nước & Làng nghề đồng bằng sông Hồng",
    summary:
      "Nghệ thuật múa rối nước hơn một nghìn năm tuổi kể chuyện đời sống nông nghiệp Bắc Bộ ngay trên mặt sân khấu nước sống động.",
    imageUrl: "/images/culture/water-puppet.jpg",
    mapsDestination: "Nhà hát Múa rối Thăng Long, Hà Nội",
    attribution: "McKay Savage · Wikimedia Commons",
    license: "CC BY 2.0",
  },
  {
    id: "culture-mekong",
    region: "Tây Nam Bộ · Cần Thơ",
    category: "Văn hóa Sông nước",
    title: "Chợ nổi Cái Răng & Đời sống trên ghe xuồng",
    summary:
      "Từ tinh mơ, hàng trăm ghe thuyền neo đậu trao đổi nông sản với cây bẹo đặc trưng — nét văn hóa giao thương sống động của miền Tây.",
    imageUrl: "/images/culture/floating-market.jpg",
    mapsDestination: "Chợ nổi Cái Răng, Cần Thơ",
    attribution: "Christophe95 · Wikimedia Commons",
    license: "CC BY-SA 4.0",
  },
  {
    id: "culture-central-highlands",
    region: "Tây Nguyên",
    category: "Di sản Phi vật thể UNESCO",
    title: "Không gian văn hóa Cồng chiêng Tây Nguyên",
    summary:
      "Tiếng cồng chiêng vang vọng trong các lễ hội cộng đồng buôn làng, gắn kết con người Tây Nguyên với núi rừng và truyền thống.",
    imageUrl: "/images/culture/cong-chieng.jpg",
    mapsDestination: "Buôn Ma Thuột, Đắk Lắk, Việt Nam",
    attribution: "Bùi Thụy Đào Nguyên · Wikimedia Commons",
    license: "CC BY-SA 3.0",
  },
];

export const SAMPLE_JOURNEY_PLANS: SampleJourneyPlan[] = [
  {
    id: "plan-hoi-an-1d",
    title: "Một ngày khám phá Hội An",
    region: "Hội An · Quảng Nam",
    duration: "1 ngày · Cảnh đẹp + Ẩm thực + Làng nghề",
    summary:
      "Kết hợp tham quan di sản kiến trúc, trải nghiệm làng gốm ven sông và thưởng thức trọn vẹn ẩm thực phố cổ.",
    aiPrompt:
      "Hãy lập lịch trình chi tiết 1 ngày khám phá Hội An kết hợp Chùa Cầu, Phố cổ, làng gốm Thanh Hà và thưởng thức Cao lầu, Cơm gà Hội An, đèn lồng buổi tối.",
    mapsDestination: "Phố cổ Hội An, Quảng Nam",
    slots: [
      {
        timeOfDay: "Buổi sáng",
        title: "Chùa Cầu & Phố cổ",
        activities: ["Tham quan Chùa Cầu (Cầu Nhật Bản)", "Dạo bộ nhà cổ tường vàng trên đường Trần Phú"],
        dishHighlight: "Thưởng thức Cao lầu buổi sáng",
      },
      {
        timeOfDay: "Buổi trưa",
        title: "Chợ Hội An & Ẩm thực địa phương",
        activities: ["Khám phá Chợ Hội An", "Nghỉ trưa tại quán cà phê cổ"],
        dishHighlight: "Ăn Cơm gà Hội An hoặc Mì Quảng",
      },
      {
        timeOfDay: "Buổi chiều",
        title: "Làng gốm Thanh Hà & Thủ công",
        activities: ["Tham quan làng gốm Thanh Hà", "Ghé xưởng làm đèn lồng thủ công"],
        dishHighlight: "Bánh mì Hội An chiều nhẹ",
      },
      {
        timeOfDay: "Buổi tối",
        title: "Đêm đèn lồng bên sông Hoài",
        activities: ["Ngắm đèn lồng phố cổ", "Dạo chợ đêm Nguyễn Hoàng"],
        dishHighlight: "Thưởng thức các món ăn đường phố",
      },
    ],
  },
  {
    id: "plan-hue-1d",
    title: "Một ngày Di sản & Ẩm thực Huế",
    region: "Huế · Thừa Thiên Huế",
    duration: "1 ngày · Cung đình + Sông Hương",
    summary:
      "Hành trình nhẹ nhàng qua Đại Nội, Chợ Đông Ba và ẩm thực cố đô tinh tế.",
    aiPrompt:
      "Hãy lập lịch trình 1 ngày ở Huế kết hợp Đại Nội Huế, Chợ Đông Ba, Sông Hương và thưởng thức Bún bò Huế, Bánh bèo, Chè Huế.",
    mapsDestination: "Đại Nội Huế, Thừa Thiên Huế",
    slots: [
      {
        timeOfDay: "Buổi sáng",
        title: "Đại Nội Huế",
        activities: ["Tham quan Hoàng thành Huế & Ngọ Môn", "Tìm hiểu kiến trúc cung đình"],
        dishHighlight: "Khởi đầu với tô Bún bò Huế",
      },
      {
        timeOfDay: "Buổi trưa",
        title: "Chợ Đông Ba",
        activities: ["Khám phá khu ẩm thực truyền thống Chợ Đông Ba"],
        dishHighlight: "Bánh bèo, bánh nậm, bánh lọc Huế",
      },
      {
        timeOfDay: "Buổi chiều & tối",
        title: "Sông Hương & Đêm cố đô",
        activities: ["Dạo bờ sông Hương lúc hoàng hôn", "Nghe ca Huế / dạo phố đi bộ"],
        dishHighlight: "Thưởng thức Chè Huế cung đình",
      },
    ],
  },
];
