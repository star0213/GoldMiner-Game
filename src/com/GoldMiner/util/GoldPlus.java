package com.GoldMiner.util;

import java.awt.*;

import static com.GoldMiner.util.Img.gold1;

//大金块类
public class GoldPlus extends Gold {
    public GoldPlus(){
        setCount(10);
        this.setX((int)(Math.random() * 650));
        this.setWidth(105);
        this.setHeight(105);
        setM(100);
        this.setImg(gold1.getImage());
    }
}
