/* =====================================================================
   DỮ LIỆU HÀNH TRÌNH HERO (module ES thuần, không tạo biến toàn cục window.TRIP)

   - Hội An sử dụng bộ ảnh tại /images/hero-journey/HoiAn/...
   - Cố Đô Huế và Hà Giang tái sử dụng trực tiếp bộ ảnh thật (Wikimedia Commons)
     đã có sẵn trong travelai-system tại /images/immersive/...
   ===================================================================== */
export const TRIP = {
  mono: ['H', 'A'],
  introLine: 'Phố cổ bên sông Hoài · Việt Nam',

  destinations: [
    /* ---------------- 1. HỘI AN (điểm mở màn) ---------------- */
    {
      slug: 'hoi-an',
      tourQuery: 'Hội An',
      province: 'Quảng Nam',
      key: 'Hội An',
      region: 'Quảng Nam · Di sản Thế giới UNESCO',
      bg: '/images/hero-journey/HoiAn/mainHoiAn.jpg',
      line: 'Hoàng hôn nhuộm vàng mái ngói âm dương, thuyền đèn lồng trôi chậm trên dòng sông Hoài.',
      ink: '#FFF6E6',
      accent: '#F2B863',
      dark: true,
      landmarks: [
        {
          id: 'chua-cau',
          name: 'Chùa Cầu Hội An',
          img: '/images/hero-journey/HoiAn/chuaCau.jpg',
          short: 'Nhịp cầu gỗ mái ngói âm dương vắt ngang nhánh sông cổ từ đầu thế kỷ XVII.',
          desc: 'Biểu tượng linh hồn của thương cảng Faifo xưa — nơi kiến trúc Nhật Bản, Hoa Kiều và chạm khắc Việt giao hòa trên bảy gian gỗ lim trầm mặc.',
          history: 'Được các thương nhân Nhật dựng khoảng đầu thế kỷ XVII, thờ Bắc Đế Trấn Vũ trị thủy giữ bình yên cho phố cảng; trùng tu nhiều lần nhưng vẫn giữ nguyên dáng cầu uốn cong mềm mại.',
          hours: '07:00 – 21:30 hằng ngày',
          price: '120.000₫ / vé tham quan phố cổ',
          address: 'Đầu đường Nguyễn Thị Minh Khai – Trần Phú, Minh An, Hội An',
          mapUrl: 'https://maps.google.com/?q=Chua+Cau+Hoi+An'
        },
        {
          id: 'phuc-kien',
          name: 'Hội Quán Phúc Kiến',
          img: '/images/hero-journey/HoiAn/phucKien.jpg',
          short: 'Tam quan gạch hồng rực rỡ và khói hương vòng xoắn ốc dưới mái ngói lưu ly.',
          desc: 'Công trình bề thế nhất của cộng đồng người Hoa gốc Phúc Kiến tại Hội An, nổi bật với cổng Tam Quan chạm rồng phượng tinh xảo và sân thiên tỉnh ngập nắng.',
          history: 'Khởi thủy là gian miếu nhỏ vớt tượng Thiên Hậu Thánh Mẫu năm 1697, sau được mở rộng thành hội quán uy nghi cầu thuận buồm xuôi gió cho thương thuyền vượt biển.',
          hours: '07:00 – 18:00 hằng ngày',
          price: 'Bao gồm trong vé tham quan phố cổ',
          address: '46 Trần Phú, Phường Minh An, Hội An',
          mapUrl: 'https://maps.google.com/?q=Hoi+Quan+Phuc+Kien+Hoi+An'
        },
        {
          id: 'song-hoai',
          name: 'Đêm Đèn Lồng Sông Hoài',
          img: '/images/hero-journey/HoiAn/hoiAnLanterns.jpg',
          short: 'Hàng trăm đóa hoa đăng giấy đỏ lững lờ phản chiếu tường vàng phố cổ.',
          desc: 'Khi nắng tắt sau rặng dừa Cẩm Nam, mặt sông Hoài bừng sáng bởi thuyền gỗ chèo tay và những dải đèn lồng lụa đủ sắc ấm.',
          history: 'Tục thả hoa đăng đêm rằm bắt nguồn từ nét tín ngưỡng cầu an của cư dân phố cảng, nay trở thành khoảnh khắc thơ mộng bậc nhất mỗi tối ở Hội An.',
          hours: '17:30 – 22:00 hằng tối',
          price: '150.000₫ / thuyền gỗ 1–3 khách',
          address: 'Bến Bạch Đằng – Cầu An Hội, Minh An, Hội An',
          mapUrl: 'https://maps.google.com/?q=Song+Hoai+Hoi+An'
        }
      ],
      dishes: [
        {
          id: 'cao-lau',
          name: 'Cao Lầu Phố Hội',
          img: '/images/hero-journey/HoiAn/caoLau.jpg',
          short: 'Sợi mì vàng tro củi tràm, thịt xá xíu rim đậm và rau sống Trà Quế thơm giòn.',
          desc: 'Món mì trứ danh chỉ đúng vị khi nấu ngay tại Hội An: sợi mì dai sần sật nhào từ nước giếng cổ Bá Lễ, chan xíu nước sốt xá xíu óng nâu và tóp mỡ giòn rụm.',
          taste: 'Vị mặn ngọt hài hòa của thịt xá xíu ngũ vị, béo bùi bánh đa chiên giòn, the mát húng lủi và cải non làng rau Trà Quế.',
          price: '35.000₫ – 55.000₫ / tô',
          whereToEat: 'Cao Lầu Thanh (26 Thái Phiên) · Không Gian Xanh (687 Hai Bà Trưng)',
          mapUrl: 'https://maps.google.com/?q=Cao+Lau+Thanh+26+Thai+Phien+Hoi+An'
        },
        {
          id: 'com-ga',
          name: 'Cơm Gà Hội An',
          img: '/images/hero-journey/HoiAn/comGa.jpg',
          short: 'Hạt cơm nấu nước luộc gà ánh nghệ vàng ươm, gà ta xé phay trộn rau răm hành tây.',
          desc: 'Đĩa cơm nóng hổi thơm mùi lá dứa và nghệ tươi, bên trên là thịt gà thả vườn da giòn thịt chắc trộn gỏi chua dịu, ăn kèm chén súp lòng nghệ và đu đủ ngâm.',
          taste: 'Cơm dẻo bùi béo nhẹ không ngấy, thịt gà ngọt tự nhiên quyện vị cay nồng của tương ớt chưng truyền thống phố Hội.',
          price: '45.000₫ – 65.000₫ / đĩa',
          whereToEat: 'Cơm Gà Bà Buội (22 Phan Chu Trinh) · Bà Nga (8 Phan Chu Trinh)',
          mapUrl: 'https://maps.google.com/?q=Com+Ga+Ba+Buoi+22+Phan+Chu+Trinh+Hoi+An'
        },
        {
          id: 'banh-mi',
          name: 'Bánh Mì Phố Cổ',
          img: '/images/hero-journey/HoiAn/banhMi.jpg',
          short: 'Ổ bánh mì hai đầu nhọn nướng than giòn tan, ngập pate gan, xá xíu và sốt gia truyền.',
          desc: 'Ổ bánh mì nóng giòn vừa ra lò được phết pate béo mịn, bơ trứng gà đánh tay, thịt nguội, chả lụa, dưa góp và rau thơm vườn quê.',
          taste: 'Vỏ bánh mỏng giòn rốp, nhân ấm đẫm sốt thịt đậm đà hòa cùng vị béo ngậy của pate và chút cay thơm kích thích vị giác.',
          price: '25.000₫ – 35.000₫ / ổ',
          whereToEat: 'Bánh Mì Phượng (2B Phan Chu Trinh) · Madam Khánh (115 Trần Cao Vân)',
          mapUrl: 'https://maps.google.com/?q=Banh+Mi+Phuong+Hoi+An'
        }
      ]
    },

    /* ---------------- 2. CỐ ĐÔ HUẾ (tái sử dụng ảnh thật sẵn có của travelai-system) ---------------- */
    {
      slug: 'hue',
      tourQuery: 'Huế',
      province: 'Thừa Thiên Huế',
      key: 'Cố Đô Huế',
      region: 'Thừa Thiên Huế · Kinh đô triều Nguyễn',
      bg: '/images/immersive/destinations/hue-hero-desktop.webp',
      line: 'Sương khói dòng Hương vương trên điện đài rêu phong và cung đàn nhã nhạc trầm lắng.',
      ink: '#F8EFFB',
      accent: '#DFB2F0',
      dark: true,
      landmarks: [
        {
          id: 'lang-khai-dinh',
          name: 'Lăng Khải Định',
          img: '/images/immersive/monuments/lang-khai-dinh-hue.webp',
          short: 'Tuyệt tác khảm sành sứ và thủy tinh màu lộng lẫy giữa triền núi Châu Chữ.',
          desc: 'Công trình giao thoa táo bạo giữa kiến trúc cung đình Việt và phong cách Á – Âu đầu thế kỷ XX với 127 bậc cấp rồng chầu dẫn lên cung Thiên Định.',
          history: 'Xây dựng suốt 11 năm (1920–1931); từng mảng tường và trần vòm được nghệ nhân ghép tay từ hàng vạn mảnh sành sứ và chai thủy tinh màu.',
          hours: '07:00 – 17:30 hằng ngày',
          price: '150.000₫ / người lớn',
          address: 'Xã Thủy Bằng, Thành phố Huế',
          mapUrl: 'https://maps.google.com/?q=Lang+Khai+Dinh+Hue'
        },
        {
          id: 'lang-tu-duc',
          name: 'Khiêm Lăng Tự Đức',
          img: '/images/immersive/monuments/lang-tu-duc-hue.webp',
          short: 'Thủy tạ Xung Khiêm soi bóng hồ Lưu Khiêm ngập hoa súng và thông reo.',
          desc: 'Khu vườn thượng uyển thơ mộng nhất trong các lăng tẩm triều Nguyễn, nơi nhà vua thi sĩ từng ngâm thơ, đọc sách và thưởng trà bên mặt hồ tĩnh lặng.',
          history: 'Khởi dựng năm 1864 tại thung lũng Dương Xuân Thượng với bố cục sơn thủy hữu tình, mềm mại không một nét thẳng cứng nhắc.',
          hours: '07:00 – 17:30 hằng ngày',
          price: '150.000₫ / người lớn',
          address: 'Thôn Thượng Ba, Phường Thủy Xuân, Huế',
          mapUrl: 'https://maps.google.com/?q=Lang+Tu+Duc+Hue'
        },
        {
          id: 'ao-dai-hue',
          name: 'Nhịp Cầu & Tà Áo Tím',
          img: '/images/immersive/culture/hue-ao-dai.webp',
          short: 'Bóng áo dài thướt tha bên nhịp cầu Trường Tiền và bờ cỏ xanh sông Hương.',
          desc: 'Dạo bước chiều tà ven bờ Bắc sông Hương, ngắm ánh hoàng hôn tím biếc buông nhẹ xuống sáu vài mười hai nhịp cầu lịch sử.',
          history: 'Chiếc áo dài ngũ thân và sắc tím Huế đã gắn bó với nếp sống thanh lịch của đất Thần Kinh suốt hơn ba thế kỷ.',
          hours: 'Đẹp nhất 06:00 – 08:30 & 16:30 – 18:30',
          price: 'Miễn phí dạo bộ ven sông Hương',
          address: 'Đường Lê Lợi – Cầu Trường Tiền, Huế',
          mapUrl: 'https://maps.google.com/?q=Cau+Truong+Tien+Hue'
        }
      ],
      dishes: [
        {
          id: 'bun-bo-hue',
          name: 'Bún Bò Huế',
          img: '/images/immersive/cuisine/bun-bo-hue.webp',
          short: 'Nước dùng xương bò ninh sả ruốc Huế trong veo mà dậy hương nồng ấm.',
          desc: 'Tô bún sợi nhỏ chuẩn vị cố đô với bắp bò hoa thái mỏng, giò heo mềm rục, chả cua quết tay vàng cam và hành ngò xanh mướt.',
          taste: 'Ngọt thanh từ xương ống, thơm nồng sả tươi và mắm ruốc lắng trong, cay dịu ớt chưng dầu điều.',
          price: '40.000₫ – 60.000₫ / tô',
          whereToEat: 'Bún Bò Mệ Kéo (20 Bạch Đằng) · Bà Tuyết (47 Nguyễn Công Trứ)',
          mapUrl: 'https://maps.google.com/?q=Bun+Bo+Me+Keo+Hue'
        },
        {
          id: 'com-hen',
          name: 'Cơm Hến Cồn Hến',
          img: '/images/immersive/cuisine/com-hen-hue.webp',
          short: 'Cơm nguội trộn hến xào măng khô, tóp mỡ, đậu phộng rang và nước hến nóng hổi.',
          desc: 'Món ăn dân dã mà cầu kỳ bậc nhất xứ Huế: hơn mười nguyên liệu nhỏ xinh hòa quyện trong một tô cơm đầy sắc màu bên cồn đất giữa sông Hương.',
          taste: 'Đủ cung bậc giòn, bùi, ngọt hến sông, thơm mắm ruốc và cay tê đầu lưỡi của ớt sừng xứ Huế.',
          price: '20.000₫ – 30.000₫ / tô',
          whereToEat: 'Cơm Hến Hoa Đông (64 Kiệt 7 Ưng Bình, Cồn Hến)',
          mapUrl: 'https://maps.google.com/?q=Com+Hen+Hoa+Dong+Hue'
        },
        {
          id: 'banh-beo',
          name: 'Bánh Bèo Chén',
          img: '/images/immersive/cuisine/banh-beo-hue.webp',
          short: 'Từng chén gốm nhỏ bột gạo mỏng mượt, rắc tôm chấy bông đỏ cam và da heo giòn.',
          desc: 'Khay bánh bèo mười chén xinh xắn vừa hấp chín tới, xoáy nhẹ ở giữa để giữ trọn muỗng nước mắm ngọt ớt xanh thơm dịu.',
          taste: 'Bột gạo mềm tan trên đầu lưỡi, tôm tươi giã tay bông tơi ngọt đậm cùng mỡ hành xanh óng.',
          price: '30.000₫ – 45.000₫ / khay',
          whereToEat: 'Quán Bà Đỏ (8 Nguyễn Bỉnh Khiêm) · Hàng Me (12 Võ Thị Sáu)',
          mapUrl: 'https://maps.google.com/?q=Banh+Beo+Ba+Do+Hue'
        }
      ]
    },

    /* ---------------- 3. HÀ GIANG (tái sử dụng ảnh thật sẵn có của travelai-system) ---------------- */
    {
      slug: 'ha-giang',
      tourQuery: 'Hà Giang',
      province: 'Hà Giang',
      key: 'Hà Giang',
      region: 'Công viên Địa chất Toàn cầu Cao nguyên đá Đồng Văn',
      bg: '/images/immersive/destinations/ha-giang-hero-desktop.webp',
      line: 'Mây trắng vờn quanh đèo đá tai mèo và tiếng khèn gọi bạn giữa phiên chợ vùng cao.',
      ink: '#EFF7F1',
      accent: '#98D8B1',
      dark: true,
      landmarks: [
        {
          id: 'ma-pi-leng',
          name: 'Đèo Mã Pí Lèng',
          img: '/images/immersive/destinations/ha-giang-midground.webp',
          short: 'Cung đường Hạnh Phúc uốn lượn trên vách đá dựng đứng nhìn xuống sông Nho Quế xanh ngọc.',
          desc: 'Một trong tứ đại đỉnh đèo hùng vĩ nhất Việt Nam, nơi hẻm vực Tu Sản sâu thẳm mở ra dưới chân mây trắng bồng bềnh.',
          history: 'Được hàng vạn thanh niên xung phong 16 dân tộc treo mình mở đá suốt 6 năm (1959–1965) để nối liền Đồng Văn – Mèo Vạc.',
          hours: 'Tham quan tự do cả ngày (đẹp nhất 07:30 – 16:30)',
          price: 'Miễn phí cung đèo · 120.000₫ thuyền hẻm Tu Sản',
          address: 'Quốc lộ 4C, Pải Lủng, Mèo Vạc, Hà Giang',
          mapUrl: 'https://maps.google.com/?q=Deo+Ma+Pi+Leng+Ha+Giang'
        },
        {
          id: 'dinh-ho-vuong',
          name: 'Dinh Thự Họ Vương',
          img: '/images/immersive/monuments/dinh-ho-vuong-ha-giang.webp',
          short: 'Viên ngọc xanh kiến trúc đá và gỗ pơ-mu ẩn mình giữa thung lũng Sà Phìn.',
          desc: 'Khu dinh thự gần một thế kỷ tuổi được bao bọc bởi hàng sa mộc cổ thụ vút thẳng, kết hợp kỹ thuật đẽo đá hoa anh túc tinh xảo của thợ vùng cao.',
          history: 'Hoàn thành đầu thế kỷ XX với ba nếp tiền – trung – hậu dinh vững chãi như một pháo đài đá giữa cao nguyên lạnh.',
          hours: '07:30 – 17:00 hằng ngày',
          price: '30.000₫ / vé tham quan',
          address: 'Thung lũng Sà Phìn, Đồng Văn, Hà Giang',
          mapUrl: 'https://maps.google.com/?q=Dinh+Thu+Ho+Vuong+Ha+Giang'
        },
        {
          id: 'cho-phien',
          name: 'Sắc Màu Thổ Cẩm Vùng Cao',
          img: '/images/immersive/culture/ha-giang-clothing.webp',
          short: 'Váy lanh thêu tay rực rỡ hội tụ trong sương sớm phiên chợ Chủ nhật Đồng Văn.',
          desc: 'Mỗi sáng cuối tuần, bà con Mông, Dao, Lô Lô từ khắp sườn núi vượt mây xuống chợ, dệt nên bức tranh văn hóa sống động và nồng hậu.',
          history: 'Phiên chợ cổ Đồng Văn nằm cạnh dãy phố trình tường trăm tuổi, lưu giữ nguyên vẹn nghề dệt lanh vẽ sáp ong truyền thống.',
          hours: '05:30 – 11:30 sáng Chủ nhật hằng tuần',
          price: 'Miễn phí tham quan',
          address: 'Phố cổ Đồng Văn, Thị trấn Đồng Văn, Hà Giang',
          mapUrl: 'https://maps.google.com/?q=Pho+Co+Dong+Van+Ha+Giang'
        }
      ],
      dishes: [
        {
          id: 'thang-co',
          name: 'Thắng Cố Đồng Văn',
          img: '/images/immersive/cuisine/thang-co-ha-giang.webp',
          short: 'Chảo súp nóng nghi ngút khói thảo quả, hạt dổi và mười hai vị gia truyền vùng cao.',
          desc: 'Thưởng thức bát thắng cố bò hầm mềm giữa tiết trời se lạnh phố núi, nhấp thêm chén rượu ngô men lá ấm sực lòng người lữ khách.',
          taste: 'Đậm ngọt thịt hầm nhừ, thơm nức thảo quả nướng, quế chi, sả núi và tiêu rừng mắc khén.',
          price: '50.000₫ – 150.000₫ / phần',
          whereToEat: 'Chợ Phiên Đồng Văn · Quán Tiến Nhị (Phố Cổ Đồng Văn)',
          mapUrl: 'https://maps.google.com/?q=Pho+Co+Dong+Van+Ha+Giang'
        },
        {
          id: 'men-men',
          name: 'Mèn Mén Ngô Đá',
          img: '/images/immersive/cuisine/men-men-ha-giang.webp',
          short: 'Bột ngô nương xay cối đá đồ hai lửa tơi xốp, dậy mùi thơm mộc mạc của núi đá.',
          desc: 'Hạt ngô vàng trồng trong hốc đá tai mèo được phơi khô, xay mịn rồi đồ cách thủy hai lần công phu cho tới khi vàng óng, mềm tơi.',
          taste: 'Vị bùi ngọt hậu rất thanh của ngô già nương cao, ăn kèm canh cải mèo hoặc thắng cố càng tròn vị.',
          price: '20.000₫ – 35.000₫ / bát',
          whereToEat: 'Chợ Sáng Đồng Văn & Mèo Vạc',
          mapUrl: 'https://maps.google.com/?q=Cho+Dong+Van+Ha+Giang'
        },
        {
          id: 'xoi-ngu-sac',
          name: 'Xôi Ngũ Sắc Nếp Nương',
          img: '/images/immersive/cuisine/xoi-ngu-sac-ha-giang.webp',
          short: 'Năm sắc màu tự nhiên từ lá cẩm, nghệ rừng, gấc chín trên hạt nếp nương căng tròn.',
          desc: 'Món xôi lễ hội của đồng bào Tày và Dao tượng trưng cho ngũ hành hòa hợp, đồ bằng chõ gỗ thơm ngát hương rừng.',
          taste: 'Dẻo thơm không dính tay, thoảng hương lá rừng thanh nhẹ chấm cùng muối vừng lạc giã dập.',
          price: '25.000₫ – 40.000₫ / đĩa',
          whereToEat: 'Phố Cổ Đồng Văn · Làng Văn Hóa Lũng Cẩm',
          mapUrl: 'https://maps.google.com/?q=Lang+Van+Hoa+Lung+Cam+Ha+Giang'
        }
      ]
    }
  ]
};
