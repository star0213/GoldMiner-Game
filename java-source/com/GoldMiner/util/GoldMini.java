package com.GoldMiner.util;

import java.awt.*;

import static com.GoldMiner.util.Img.gold3;

// 小金块类
public class GoldMini extends Gold {
    public GoldMini() {
        setCount(2);
        this.setWidth(36);
        this.setHeight(36);
        setM(20);
        this.setImg(gold3.getImage());
    }
}